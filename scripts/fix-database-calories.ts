import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

async function main() {
  console.log('Reconciling calories in database...');

  // 1. Reconcile all MealFood records
  const foodItems = await prisma.mealFood.findMany();
  console.log(`Checking ${foodItems.length} food items...`);
  let updatedFoods = 0;
  for (const food of foodItems) {
    const calculatedKcal = Math.round(
      (food.proteinG || 0) * 4 + (food.carbsG || 0) * 4 + (food.fatG || 0) * 9
    );
    if (food.calories !== calculatedKcal) {
      await prisma.mealFood.update({
        where: { id: food.id },
        data: { calories: calculatedKcal }
      });
      updatedFoods++;
    }
  }
  console.log(`Updated ${updatedFoods} food items.`);

  // 2. Reconcile all Meal records
  const meals = await prisma.meal.findMany();
  console.log(`Checking ${meals.length} meals...`);
  let updatedMeals = 0;
  for (const m of meals) {
    const calculatedKcal = Math.round(
      (m.proteinG || 0) * 4 + (m.carbsG || 0) * 4 + (m.fatG || 0) * 9
    );
    if (m.totalKcal !== calculatedKcal) {
      await prisma.meal.update({
        where: { id: m.id },
        data: { totalKcal: calculatedKcal }
      });
      updatedMeals++;
    }
  }
  console.log(`Updated ${updatedMeals} meals.`);

  // 3. Reconcile all MealPlan records
  const plans = await prisma.mealPlan.findMany();
  console.log(`Checking ${plans.length} meal plans...`);
  let updatedPlans = 0;
  for (const plan of plans) {
    const calculatedKcal = Math.round(
      (plan.proteinG || 0) * 4 + (plan.carbsG || 0) * 4 + (plan.fatG || 0) * 9
    );
    if (plan.totalKcal !== calculatedKcal) {
      await prisma.mealPlan.update({
        where: { id: plan.id },
        data: { totalKcal: calculatedKcal }
      });
      updatedPlans++;
    }
  }
  console.log(`Updated ${updatedPlans} meal plans.`);
  
  console.log('Database calories reconciliation complete.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
