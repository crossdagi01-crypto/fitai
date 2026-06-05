import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateJSONWithFallback } from '@/lib/ai/ai-service';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { z } from 'zod';

const SwapSchema = z.object({
  mealId: z.string()
});

interface SwappedMealData {
  mealName: string;
  totalKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  foods: Array<{
    foodId: string;
    foodName: string;
    amountG: number;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }>;
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimitResponse = await rejectIfAiRateLimited(session.user.id);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await req.json();
    const { mealId } = SwapSchema.parse(body);

    // Fetch the meal
    const originalMeal = await prisma.meal.findFirst({
      where: { id: mealId, userId: session.user.id },
      include: { foods: true }
    });

    if (!originalMeal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
    }

    // Fetch user preferences
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { profile: true, dietary: true }
    });

    if (!user || !user.dietary) {
      return NextResponse.json({ error: 'User preferences not found' }, { status: 400 });
    }

    const { dietary } = user;

    const prompt = `You are a professional nutritionist. The user wants to swap a single meal in their meal plan.

ORIGINAL MEAL TO REPLACE:
- Name: ${originalMeal.mealName}
- Target Calories: ${originalMeal.totalKcal} kcal
- Target Protein: ${originalMeal.proteinG}g
- Target Carbs: ${originalMeal.carbsG}g
- Target Fat: ${originalMeal.fatG}g

USER PREFERENCES:
- Restrictions: ${dietary.restrictions.length ? dietary.restrictions.join(', ') : 'None'}
- Allergies: ${dietary.allergies.length ? dietary.allergies.join(', ') : 'None'}
- Preferred Cuisines: ${dietary.cuisines.length ? dietary.cuisines.join(', ') : 'Any'}

Generate ONE alternative meal option that has a similar nutritional profile. It must be different from the original meal but fit within ±10% of the target calories and macros.
Return ONLY valid JSON. Conform exactly to this structure:
{
  "mealName": "<alternative meal name>",
  "totalKcal": <number>,
  "proteinG": <number>,
  "carbsG": <number>,
  "fatG": <number>,
  "foods": [
    {
      "foodId": "custom-<name-slug>",
      "foodName": "<specific food name>",
      "amountG": <grams as number>,
      "calories": <number>,
      "proteinG": <number>,
      "carbsG": <number>,
      "fatG": <number>
    }
  ]
}`;

    const result = await generateJSONWithFallback<SwappedMealData>({
      userId: session.user.id,
      taskType: 'MEAL_PLAN',
      prompt
    });

    const swapped = result.data;

    // Update the database in a transaction
    const updatedMeal = await prisma.$transaction(async (tx) => {
      // 1. Delete original food items
      await tx.mealFood.deleteMany({
        where: { mealId: originalMeal.id }
      });

      // 2. Update meal fields
      const updated = await tx.meal.update({
        where: { id: originalMeal.id },
        data: {
          mealName: swapped.mealName,
          totalKcal: swapped.totalKcal,
          proteinG: swapped.proteinG,
          carbsG: swapped.carbsG,
          fatG: swapped.fatG
        }
      });

      // 3. Insert new food items
      if (swapped.foods.length > 0) {
        await tx.mealFood.createMany({
          data: swapped.foods.map((f) => ({
            mealId: originalMeal.id,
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

      // Fetch full updated meal
      return tx.meal.findUnique({
        where: { id: originalMeal.id },
        include: { foods: true }
      });
    });

    return NextResponse.json({ success: true, meal: updatedMeal });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[MEAL_SWAP_ERROR]', err);
    return NextResponse.json({ error: err.message || 'Failed to swap meal' }, { status: 500 });
  }
}
