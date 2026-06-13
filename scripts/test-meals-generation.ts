import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

import { generateMealPlan } from '../src/lib/ai/meal-plan-generator';

const prisma = new PrismaClient();

async function main() {
  const userId = 'cmq83lyej0003gd44qxmznqb4';
  console.log(`Fetching user details for ID: ${userId}...`);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true, dietary: true }
  });

  if (!user?.profile || !user?.dietary) {
    console.error('User profile or dietary info not found in DB!');
    process.exit(1);
  }

  const { profile, dietary } = user;
  console.log('User Profile Goal:', profile.goal);
  console.log('User Dietary Restrictions:', dietary.restrictions);

  console.log('Starting generateMealPlan...');
  try {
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

    console.log('SUCCESS! Generated meal plan details:');
    console.log('Total Calories:', generated.totalKcal);
    console.log('Protein:', generated.proteinG);
    console.log('Carbs:', generated.carbsG);
    console.log('Fat:', generated.fatG);
    console.log('Meals count:', generated.meals?.length);
    console.log('Shopping list length:', generated.shoppingList?.length);
  } catch (error: any) {
    console.error('ERROR during generation:');
    console.error(error);
    if (error.cause) {
      console.error('Error cause:', error.cause);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
