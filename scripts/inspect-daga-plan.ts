import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findFirst({
    where: { email: 'crossdagi01@gmail.com' },
    include: {
      profile: true,
      mealPlans: {
        where: { status: { not: 'ARCHIVED' } },
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: {
          meals: {
            include: { foods: true }
          }
        }
      }
    }
  });

  if (!user) {
    console.log('User not found');
    return;
  }

  console.log('User profile goals:', {
    goal: user.profile?.goal,
    weightKg: user.profile?.weightKg,
    tdee: user.profile?.tdee
  });

  const plan = user.mealPlans[0];
  if (!plan) {
    console.log('No meal plan found');
    return;
  }

  console.log('Meal plan summary:', {
    id: plan.id,
    weekNumber: plan.weekNumber,
    status: plan.status,
    totalKcal: plan.totalKcal,
    proteinG: plan.proteinG,
    carbsG: plan.carbsG,
    fatG: plan.fatG
  });

  const todayNum = new Date().getDay() === 0 ? 7 : new Date().getDay();
  console.log(`Today is day ${todayNum} of the week.`);

  const todayMeals = plan.meals.filter(m => m.dayNumber === todayNum);
  console.log(`Today's meals (${todayMeals.length}):`);
  let sumKcal = 0;
  let sumP = 0;
  let sumC = 0;
  let sumF = 0;
  for (const m of todayMeals) {
    console.log(` - Meal ${m.id} (${m.mealName}): ${m.totalKcal} kcal, P:${m.proteinG}g, C:${m.carbsG}g, F:${m.fatG}g`);
    sumKcal += m.totalKcal || 0;
    sumP += m.proteinG || 0;
    sumC += m.carbsG || 0;
    sumF += m.fatG || 0;
  }
  console.log(`Sum of today's meals macros:`);
  console.log(` - totalKcal: ${sumKcal}`);
  console.log(` - Protein: ${sumP}g (${sumP * 4} kcal)`);
  console.log(` - Carbs: ${sumC}g (${sumC * 4} kcal)`);
  console.log(` - Fat: ${sumF}g (${sumF * 9} kcal)`);
  console.log(` - Sum of macro calories: ${sumP * 4 + sumC * 4 + sumF * 9} kcal`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
