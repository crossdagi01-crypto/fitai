import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { generateMealPlan } from '@/lib/ai/meal-plan-generator';
import { validateMealPlanSafety } from '@/lib/ai/safety-validator';
import { generateCoachReview, assignCoach } from '@/lib/ai/persona-engine';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { calculateMacros } from '@/lib/utils/tdee';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimitResponse = await rejectIfAiRateLimited(session.user.id);
    if (rateLimitResponse) return rateLimitResponse;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { profile: true, dietary: true, coachAssignment: true }
    });

    if (!user?.profile || !user?.dietary) {
      return NextResponse.json({ error: 'Complete onboarding first' }, { status: 400 });
    }

    const { profile, dietary } = user;

    const existingPlans = await prisma.mealPlan.count({
      where: { userId: session.user.id }
    });
    const weekNumber = existingPlans + 1;

    const calculated = calculateMacros(
      profile.weightKg ?? 70,
      profile.bodyFatPct,
      profile.goal ?? 'HEALTHY',
      profile.tdee ?? 2000
    );

    const generated = await generateMealPlan(session.user.id, {
      userName: user.name ?? 'User',
      age: profile.age ?? 25,
      sex: (profile.sex as 'MALE' | 'FEMALE') ?? 'MALE',
      weightKg: profile.weightKg ?? 70,
      heightCm: profile.heightCm ?? 170,
      goal: profile.goal ?? 'HEALTHY',
      targetKcal: calculated.calories,
      targetProtein: calculated.protein,
      targetCarbs: calculated.carbs,
      targetFat: calculated.fat,
      restrictions: dietary.restrictions,
      allergies: dietary.allergies,
      cuisines: dietary.cuisines,
      mealCount: dietary.mealCount,
      cookTime: dietary.cookTime ?? '30-60min',
      dislikes: []
    });

    const safety = validateMealPlanSafety(generated, {
      sex: (profile.sex as 'MALE' | 'FEMALE') ?? 'MALE',
      weightKg: profile.weightKg ?? 70,
      allergies: dietary.allergies,
      goal: profile.goal ?? 'HEALTHY'
    });

    const mealPlan = await prisma.$transaction(
      async (tx) => {
        const plan = await tx.mealPlan.create({
          data: {
            userId: session.user.id,
            weekNumber,
            startDate: new Date(),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            totalKcal: Math.round(
              (generated.proteinG || 0) * 4 +
                (generated.carbsG || 0) * 4 +
                (generated.fatG || 0) * 9
            ),
            proteinG: generated.proteinG,
            carbsG: generated.carbsG,
            fatG: generated.fatG,
            status: safety.passed ? 'APPROVED' : 'FLAGGED',
            safetyWarnings: safety.warnings,
            safetyBlockers: safety.blockers,
            shoppingList: generated.shoppingList as object,
            notes: generated.notes,
            aiModel: `${generated.provider}:${generated.model}`
          }
        });

        for (const meal of generated.meals) {
          const mealRecord = await tx.meal.create({
            data: {
              mealPlanId: plan.id,
              userId: session.user.id,
              dayNumber: meal.dayNumber,
              mealNumber: meal.mealNumber,
              mealName: meal.mealName,
              scheduledAt: meal.scheduledAt,
              totalKcal: Math.round(
                (meal.proteinG || 0) * 4 + (meal.carbsG || 0) * 4 + (meal.fatG || 0) * 9
              ),
              proteinG: meal.proteinG,
              carbsG: meal.carbsG,
              fatG: meal.fatG
            }
          });

          if (meal.foods.length > 0) {
            await tx.mealFood.createMany({
              data: meal.foods.map((f) => ({
                mealId: mealRecord.id,
                foodId: f.foodId,
                foodName: f.foodName,
                amountG: f.amountG,
                calories: Math.round(
                  (f.proteinG || 0) * 4 + (f.carbsG || 0) * 4 + (f.fatG || 0) * 9
                ),
                proteinG: f.proteinG,
                carbsG: f.carbsG,
                fatG: f.fatG
              }))
            });
          }
        }

        const coachId = user.coachAssignment?.coachId ?? assignCoach(profile.goal ?? 'HEALTHY');
        generateCoachReview({
          userId: session.user.id,
          coachId: coachId as Parameters<typeof generateCoachReview>[0]['coachId'],
          userName: user.name?.split(' ')[0] ?? 'there',
          weekNumber,
          totalKcal: Math.round(
            (generated.proteinG || 0) * 4 + (generated.carbsG || 0) * 4 + (generated.fatG || 0) * 9
          ),
          goal: profile.goal ?? 'HEALTHY',
          warnings: safety.warnings,
          proteinG: generated.proteinG,
          carbsG: generated.carbsG,
          fatG: generated.fatG
        })
          .then(async (message) => {
            await prisma.planReview.create({
              data: {
                mealPlanId: plan.id,
                coachId,
                coachMessage: message,
                status: 'DELIVERED',
                deliveredAt: new Date()
              }
            });
            await prisma.mealPlan.update({
              where: { id: plan.id },
              data: { status: safety.passed ? 'APPROVED' : 'FLAGGED' }
            });
          })
          .catch((e) => logger.error('[MEALS_GENERATE] Coach review generation failed', e));

        return plan;
      },
      {
        timeout: 30000
      }
    );

    return NextResponse.json({
      success: true,
      mealPlanId: mealPlan.id,
      weekNumber,
      safety,
      totalKcal: generated.totalKcal,
      status: mealPlan.status
    });
  } catch (err) {
    logger.error('[MEALS_GENERATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to generate meal plan' }, { status: 500 });
  }
}
