import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { MealPlanClient } from '@/features/meals/components/meal-plan-client';
import { AdvancedMealFeatures } from '@/features/meals/components/advanced-meal-features';
import { FeaturedFoodsShowcase } from '@/features/meals/components/featured-foods-showcase';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Meal Plan — FitLife AI',
  description: 'Your AI-generated meal plan with dynamic macro tracking'
};

export default async function MealsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const [allPlans, profile] = await Promise.all([
    prisma.mealPlan.findMany({
      where: {
        userId: session.user.id,
        status: { not: 'ARCHIVED' }
      },
      orderBy: { weekNumber: 'asc' },
      include: {
        meals: {
          include: { foods: true },
          orderBy: [{ dayNumber: 'asc' }, { mealNumber: 'asc' }]
        }
      }
    }),
    prisma.userProfile.findUnique({ where: { userId: session.user.id } })
  ]);

  const targetKcal = profile?.tdee ?? 2000;
  const targetProtein = Math.round((profile?.weightKg ?? 70) * 1.8);

  // Serialize plans for the client component
  const serializedPlans = allPlans.map((plan) => {
    const weekPlan = Array.from({ length: 7 }, (_, i) => {
      const dayNum = i + 1;
      const dayMeals = (plan.meals ?? []).filter((m) => m.dayNumber === dayNum);
      return {
        dayNumber: dayNum,
        meals: dayMeals.map((m) => ({
          id: m.id,
          mealName: m.mealName,
          mealNumber: m.mealNumber,
          scheduledAt: m.scheduledAt,
          totalKcal: m.totalKcal,
          proteinG: m.proteinG,
          carbsG: m.carbsG,
          fatG: m.fatG,
          foods: m.foods.map((f) => ({
            foodName: f.foodName,
            amountG: f.amountG,
            calories: f.calories,
            proteinG: f.proteinG
          }))
        })),
        totalKcal: dayMeals.reduce((sum, m) => sum + (m.totalKcal ?? 0), 0),
        proteinG: dayMeals.reduce((sum, m) => sum + (m.proteinG ?? 0), 0)
      };
    });

    return {
      id: plan.id,
      weekNumber: plan.weekNumber,
      weekPlan,
      notes: plan.notes,
      totalKcal: plan.totalKcal,
      proteinG: plan.proteinG
    };
  });

  const hasPlan = serializedPlans.length > 0;
  const activePlan = serializedPlans[0] || null;

  return (
    <PageContainer>
      <div className='space-y-8'>
        <MealPlanClient
          allPlans={serializedPlans}
          targetKcal={targetKcal}
          targetProtein={targetProtein}
          hasplan={hasPlan}
          generating={false}
        />
        <AdvancedMealFeatures mealPlanId={activePlan?.id} />
        <FeaturedFoodsShowcase />
      </div>
    </PageContainer>
  );
}
