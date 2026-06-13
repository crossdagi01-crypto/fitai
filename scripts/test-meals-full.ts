import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

import { generateMealPlan } from '../src/lib/ai/meal-plan-generator';
import { validateMealPlanSafety } from '../src/lib/ai/safety-validator';

const prisma = new PrismaClient();

async function main() {
  const userId = 'cmq83lyej0003gd44qxmznqb4';
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true, dietary: true, coachAssignment: true }
  });

  if (!user?.profile || !user?.dietary) {
    console.error('Profile or dietary not found!');
    process.exit(1);
  }

  const { profile, dietary } = user;

  const existingPlans = await prisma.mealPlan.count({
    where: { userId }
  });
  const weekNumber = existingPlans + 1;

  console.log('Generating meal plan...');
  const generated = await generateMealPlan(userId, {
    userName: user.name ?? 'User',
    age: profile.age ?? 25,
    sex: (profile.sex as 'MALE' | 'FEMALE') ?? 'MALE',
    weightKg: profile.weightKg ?? 70,
    heightCm: profile.heightCm ?? 170,
    goal: profile.goal ?? 'HEALTHY',
    targetKcal: profile.tdee ?? 2000,
    targetProtein: Math.round((profile.weightKg ?? 70) * 1.8),
    targetCarbs: Math.round(((profile.tdee ?? 2000) * 0.45) / 4),
    targetFat: Math.round(((profile.tdee ?? 2000) * 0.28) / 9),
    restrictions: dietary.restrictions,
    allergies: dietary.allergies,
    cuisines: dietary.cuisines,
    mealCount: dietary.mealCount,
    cookTime: dietary.cookTime ?? '30-60min',
    dislikes: []
  });

  console.log('Validating safety...');
  const safety = validateMealPlanSafety(generated, {
    sex: (profile.sex as 'MALE' | 'FEMALE') ?? 'MALE',
    weightKg: profile.weightKg ?? 70,
    allergies: dietary.allergies,
    goal: profile.goal ?? 'HEALTHY'
  });

  console.log('Starting transaction write...');
  try {
    const mealPlan = await prisma.$transaction(
      async (tx) => {
        const plan = await tx.mealPlan.create({
          data: {
            userId,
            weekNumber,
            startDate: new Date(),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            totalKcal: generated.totalKcal,
            proteinG: generated.proteinG,
            carbsG: generated.carbsG,
            fatG: generated.fatG,
            status: safety.passed ? 'UNDER_REVIEW' : 'FLAGGED',
            safetyWarnings: safety.warnings,
            safetyBlockers: safety.blockers,
            shoppingList: generated.shoppingList as object,
            notes: generated.notes,
            aiModel: `${generated.provider}:${generated.model}`
          }
        });

        for (const meal of generated.meals) {
          console.log(`Creating meal: Day ${meal.dayNumber}, Number ${meal.mealNumber}, Name ${meal.mealName}`);
          const mealRecord = await tx.meal.create({
            data: {
              mealPlanId: plan.id,
              userId,
              dayNumber: meal.dayNumber,
              mealNumber: meal.mealNumber,
              mealName: meal.mealName,
              scheduledAt: meal.scheduledAt,
              totalKcal: meal.totalKcal,
              proteinG: meal.proteinG,
              carbsG: meal.carbsG,
              fatG: meal.fatG
            }
          });

          if (meal.foods && meal.foods.length > 0) {
            await tx.mealFood.createMany({
              data: meal.foods.map((f) => ({
                mealId: mealRecord.id,
                foodId: f.foodId,
                foodName: f.foodName,
                amountG: f.amountG,
                calories: f.calories,
                proteinG: f.proteinG,
                carbsG: f.carbsG,
                fatG: f.fatG
              }))
            });
          }
        }
        return plan;
      },
      { timeout: 30000 }
    );
    console.log('SUCCESS! Transaction completed, plan ID:', mealPlan.id);
  } catch (error) {
    console.error('TRANSACTION ERROR:');
    console.error(error);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
