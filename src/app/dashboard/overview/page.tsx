import PageContainer from '@/components/layout/page-container';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { COACHES } from '@/lib/ai/persona-engine';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { DashboardMetricCards } from '@/features/overview/components/dashboard-metric-cards';
import { CoachMessageCard } from '@/features/overview/components/coach-message-card';
import { WeeklyMuscleMap } from '@/features/overview/components/weekly-muscle-map';
import { TodayWorkoutCard } from '@/features/overview/components/today-workout-card';
import { TodayMealsCard } from '@/features/overview/components/today-meals-card';
import { MacroProgressCard } from '@/features/overview/components/macro-progress-card';
import { GamificationCard } from '@/features/overview/components/gamification-card';
import { HabitsCheckinCard } from '@/features/overview/components/habits-checkin-card';
import { UserDashboardAd } from '@/features/overview/components/user-dashboard-ad';
import { CustomIcons } from '@/components/custom-icons';
import { calculateMacros } from '@/lib/utils/tdee';

export const metadata: Metadata = {
  title: 'Dashboard — FitLife AI',
  description: 'Your personalized fitness dashboard'
};

export default async function DashboardOverviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await dbSafe(
    () => prisma.partner.findUnique({ where: { userId: session.user.id }, select: { id: true } }),
    null,
    'overview/partner'
  );

  if (session.user.role === 'PARTNER' || partner) {
    redirect('/dashboard/partner');
  }

  const dbUser = await dbSafe(
    () =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        include: {
          profile: true,
          dietary: true,
          coachAssignment: true,
          mealPlans: {
            where: { status: { not: 'ARCHIVED' } },
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              review: true,
              meals: {
                where: {
                  dayNumber: new Date().getDay() === 0 ? 7 : new Date().getDay()
                },
                include: { foods: true }
              }
            }
          },
          trainingPrograms: {
            where: { status: 'active' },
            take: 1,
            include: {
              sessions: {
                where: {
                  scheduledDate: {
                    gte: new Date(new Date().setHours(0, 0, 0, 0)),
                    lt: new Date(new Date().setHours(23, 59, 59, 999))
                  }
                },
                include: {
                  exercises: { orderBy: { orderIndex: 'asc' } }
                }
              }
            }
          },
          progressLogs: {
            orderBy: { loggedAt: 'desc' },
            take: 7
          }
        }
      }),
    null,
    'overview/user'
  );

  let user = dbUser;
  if (!user) {
    // Fail-open: If database is offline, fall back to a mock user profile to prevent crash / redirection loops
    user = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name || 'User',
      image: session.user.image,
      role: session.user.role,
      profile: {
        weightKg: 70,
        heightCm: 175,
        age: 28,
        gender: 'MALE',
        goal: 'HEALTHY',
        activityLevel: 'MODERATE',
        onboardingComplete: true
      },
      dietary: {
        mealsPerDay: 4,
        caloriesTarget: 2200,
        proteinTarget: 140,
        carbsTarget: 250,
        fatTarget: 70
      },
      coachAssignment: null,
      mealPlans: [],
      trainingPrograms: [],
      progressLogs: []
    } as any;
  }
  user = user as NonNullable<typeof user>;

  // Redirect to onboarding if not completed (bypass for admins and impersonated sessions)
  const isImpersonating = (session as any).isImpersonating;
  if (session.user.role !== 'ADMIN' && !isImpersonating && !user.profile?.onboardingComplete) {
    redirect('/onboarding');
  }

  const currentMealPlan = user.mealPlans[0] ?? null;
  const currentProgram = user.trainingPrograms[0] ?? null;
  const todaySession = currentProgram?.sessions[0] ?? null;
  const todayMeals = currentMealPlan?.meals ?? [];
  const coach = user.coachAssignment?.coachId
    ? COACHES[user.coachAssignment.coachId as keyof typeof COACHES]
    : null;
  const latestReview = currentMealPlan?.review ?? null;

  // Calculate today's consumed macros (simplified — in production track via food logging)
  const todayMacros = todayMeals.reduce(
    (acc, meal) => ({
      calories: acc.calories + (meal.totalKcal ?? 0),
      protein: acc.protein + (meal.proteinG ?? 0),
      carbs: acc.carbs + (meal.carbsG ?? 0),
      fat: acc.fat + (meal.fatG ?? 0)
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const calculated = calculateMacros(
    user.profile?.weightKg ?? 70,
    user.profile?.bodyFatPct ?? null,
    user.profile?.goal ?? 'HEALTHY',
    user.profile?.tdee ?? 2000
  );

  const todayTargets =
    currentMealPlan && todayMeals.length > 0
      ? todayMeals.reduce(
          (acc, meal) => ({
            calories: acc.calories + (meal.totalKcal ?? 0),
            protein: acc.protein + (meal.proteinG ?? 0),
            carbs: acc.carbs + (meal.carbsG ?? 0),
            fat: acc.fat + (meal.fatG ?? 0)
          }),
          { calories: 0, protein: 0, carbs: 0, fat: 0 }
        )
      : {
          calories: calculated.calories,
          protein: calculated.protein,
          carbs: calculated.carbs,
          fat: calculated.fat
        };

  return (
    <PageContainer>
      <div className='space-y-6'>
        {/* Greeting */}
        <div>
          <h1 className='text-2xl font-bold'>
            Good {getGreeting()}, {user.name?.split(' ')[0] ?? 'there'}
          </h1>
          <div className='text-muted-foreground text-sm mt-1'>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric'
            })}
            {user.profile?.currentStreak ? (
              <span className='inline-flex items-center gap-1 ml-1'>
                ·&nbsp;
                <CustomIcons.StreakFlame size={16} animated />
                &nbsp;{user.profile.currentStreak}-day streak!
              </span>
            ) : (
              ''
            )}
          </div>
        </div>

        {/* Targeted Ad Banner */}
        <UserDashboardAd />

        {/* Top metric cards */}
        <DashboardMetricCards
          tdee={user.profile?.tdee ?? 2000}
          targetKcal={todayMacros.calories}
          currentStreak={user.profile?.currentStreak ?? 0}
          weeklyWorkouts={currentProgram?.sessions?.length ?? 0}
          planStatus={currentMealPlan?.status ?? 'PENDING_REVIEW'}
        />

        {/* Main 2-col grid */}
        <div className='grid gap-6 lg:grid-cols-3'>
          {/* Left 2/3 */}
          <div className='space-y-6 lg:col-span-2'>
            {/* Coach message */}
            {coach && (
              <CoachMessageCard
                coach={coach}
                review={latestReview}
                userName={user.name?.split(' ')[0] ?? 'there'}
              />
            )}

            {/* Today's workout */}
            <TodayWorkoutCard
              session={todaySession}
              programGoal={user.profile?.goal ?? 'HEALTHY'}
              hasActiveProgram={!!currentProgram}
            />

            {/* Today's meals */}
            <TodayMealsCard
              meals={todayMeals}
              targetKcal={user.profile?.tdee ?? 2000}
              hasPlan={!!currentMealPlan}
            />
          </div>

          {/* Right 1/3 */}
          <div className='space-y-6'>
            {/* Macro progress */}
            <MacroProgressCard consumed={todayMacros} targets={todayTargets} />

            {/* Weekly muscle map */}
            <WeeklyMuscleMap userId={user.id} />

            {/* Gamification */}
            <GamificationCard />

            {/* Daily check-in */}
            <HabitsCheckinCard />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
