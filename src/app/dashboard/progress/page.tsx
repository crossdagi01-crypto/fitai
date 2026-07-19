import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { ProgressPageClient } from '@/features/progress/components/progress-page-client';
import type { Metadata } from 'next';
import { startOfWeek, endOfWeek } from 'date-fns';

export const metadata: Metadata = {
  title: 'Progress — FitLife AI',
  description: 'Track your weight, training volume, and nutrition progress'
};

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default async function ProgressPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [progressLogs, profile, weekSessions, currentMealPlan] = await Promise.all([
    dbSafe(
      () =>
        prisma.progressLog.findMany({
          where: { userId: session.user.id, loggedAt: { gte: thirtyDaysAgo } },
          orderBy: { loggedAt: 'asc' }
        }),
      []
    ),
    dbSafe(() => prisma.userProfile.findUnique({ where: { userId: session.user.id } }), null),
    dbSafe(
      () =>
        prisma.trainingSession.findMany({
          where: {
            userId: session.user.id,
            scheduledDate: {
              gte: startOfWeek(new Date(), { weekStartsOn: 1 }),
              lte: endOfWeek(new Date(), { weekStartsOn: 1 })
            },
            status: 'COMPLETED'
          },
          include: { logs: true }
        }),
      []
    ),
    dbSafe(
      () =>
        prisma.mealPlan.findFirst({
          where: { userId: session.user.id, status: { not: 'ARCHIVED' } },
          orderBy: { createdAt: 'desc' },
          include: {
            meals: {
              where: { dayNumber: new Date().getDay() === 0 ? 7 : new Date().getDay() },
              include: { foods: true }
            }
          }
        }),
      null
    )
  ]);

  // Build 7-day volume data
  const volumeWeek = WEEK_DAYS.map((day, i) => {
    const dayNum = i + 1; // 1=Mon
    const daySessions = weekSessions.filter((s) => s.dayOfWeek === dayNum);
    const volume = daySessions.reduce((sum, s) => sum + s.logs.length, 0);
    return { day, volume, sessions: daySessions.length };
  });

  // Today's macros from meal plan
  const todayMeals = currentMealPlan?.meals ?? [];
  const todayMacros = todayMeals.reduce(
    (acc, meal) => ({
      protein: acc.protein + (meal.proteinG ?? 0),
      carbs: acc.carbs + (meal.carbsG ?? 0),
      fat: acc.fat + (meal.fatG ?? 0)
    }),
    { protein: 0, carbs: 0, fat: 0 }
  );

  const targetMacros = {
    protein: Math.round((profile?.weightKg ?? 70) * 1.8),
    carbs: Math.round(((profile?.tdee ?? 2000) * 0.45) / 4),
    fat: Math.round(((profile?.tdee ?? 2000) * 0.28) / 9)
  };

  return (
    <PageContainer>
      <ProgressPageClient
        logs={progressLogs.map((l) => ({
          id: l.id,
          loggedAt: l.loggedAt.toISOString(),
          weightKg: l.weightKg,
          bodyFatPct: l.bodyFatPct,
          energyLevel: l.energyLevel,
          sleepHours: l.sleepHours,
          waterCups: l.waterCups,
          moodScore: l.moodScore,
          // Body measurements
          chestCm: (l as any).chestCm ?? null,
          waistCm: (l as any).waistCm ?? null,
          hipsCm: (l as any).hipsCm ?? null,
          armsCm: (l as any).armsCm ?? null,
          thighsCm: (l as any).thighsCm ?? null
        }))}
        volumeWeek={volumeWeek}
        profile={
          profile
            ? {
                weightKg: profile.weightKg,
                targetWeightKg: profile.targetWeightKg,
                currentStreak: profile.currentStreak,
                longestStreak: profile.longestStreak,
                totalWorkouts: profile.totalWorkouts,
                tdee: profile.tdee
              }
            : null
        }
        todayMacros={todayMacros}
        targetMacros={targetMacros}
      />
    </PageContainer>
  );
}
