import { generateJSONWithFallback } from './ai-service';

export interface MealFood {
  foodId: string;
  foodName: string;
  amountG: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface Meal {
  dayNumber: number;
  mealNumber: number;
  mealName: string;
  scheduledAt: string;
  totalKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  foods: MealFood[];
}

export interface GeneratedMealPlan {
  totalKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  meals: Meal[];
  shoppingList: string[];
  notes: string;
}

export interface MealPlanInput {
  userName: string;
  age: number;
  sex: 'MALE' | 'FEMALE';
  weightKg: number;
  heightCm: number;
  goal: string;
  targetKcal: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  restrictions: string[];
  allergies: string[];
  cuisines: string[];
  mealCount: number;
  cookTime: string;
  dislikes: string[];
}

/**
 * Generate a 7-day meal plan using Gemini 2.5 Flash
 * Returns structured JSON conforming to MealPlan schema
 */
export async function generateMealPlan(
  userId: string,
  input: MealPlanInput
): Promise<GeneratedMealPlan & { provider: string; model: string }> {
  const prompt = `
Generate a complete 7-day meal plan for a fitness platform client. Return ONLY valid JSON.

CLIENT PROFILE:
- Name: ${input.userName}
- Age: ${input.age}, Sex: ${input.sex}
- Weight: ${input.weightKg}kg, Height: ${input.heightCm}cm
- Goal: ${input.goal}
- Target Calories: ${input.targetKcal} kcal/day
- Macro targets: ${input.targetProtein}g protein, ${input.targetCarbs}g carbs, ${input.targetFat}g fat

PREFERENCES:
- Dietary restrictions: ${input.restrictions.length ? input.restrictions.join(', ') : 'None'}
- Allergies: ${input.allergies.length ? input.allergies.join(', ') : 'None'}
- Preferred cuisines: ${input.cuisines.length ? input.cuisines.join(', ') : 'Any'}
- Meals per day: ${input.mealCount}
- Preferred cook time: ${input.cookTime || 'Any'}
- Foods to avoid: ${input.dislikes.length ? input.dislikes.join(', ') : 'None'}

SPECIAL INSTRUCTIONS:
1. ETHIOPIAN CUISINE INTEGRATION: Always prioritize/include healthy Ethiopian dishes when appropriate (e.g. Injera with Shiro, lean Beef/Chicken Tibs, Beyaynetu, scrambled eggs with onions and green peppers, etc.).
2. CARB CYCLING PROTOCOL: Structure the week with Carb Cycling:
   - High Carb Days: Day 1, Day 3, Day 5 (increase carbs by 20%, lower fats by 15%)
   - Low Carb Days: Day 2, Day 4, Day 6 (decrease carbs by 20%, increase fats by 15%)
   - Moderate Carb Day: Day 7 (standard targets)
   Adjust individual day totalKcal/carbsG/fatG/proteinG targets accordingly in the meals breakdown while maintaining the weekly average.
3. MICRONUTRIENT & HEALTH OPTIMIZATION: Ensure meals are rich in Vitamin D, Vitamin B12, Iron, Calcium, Omega-3, Zinc, Magnesium, Potassium, Folate, and Dietary Fiber. Mention the daily/weekly highlight of these key micronutrients in the "notes" section.
4. MEAL PREP BATCHING: Group meals with common ingredients so the client can batch-prep.

Return this exact JSON structure:
{
  "totalKcal": <average daily kcal as number>,
  "proteinG": <average daily protein as number>,
  "carbsG": <average daily carbs as number>,
  "fatG": <average daily fat as number>,
  "meals": [
    {
      "dayNumber": <1-7>,
      "mealNumber": <1 to mealCount>,
      "mealName": "<Breakfast|Morning Snack|Lunch|Afternoon Snack|Dinner>",
      "scheduledAt": "<HH:MM 24h>",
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
    }
  ],
  "shoppingList": ["<ingredient with quantity>"],
  "notes": "<detailed nutritionist notes about the plan including micronutrients highlight and carb cycling pattern>"
}

REQUIREMENTS:
- Generate exactly ${input.mealCount * 7} meal objects (${input.mealCount} per day × 7 days)
- Each meal must have 2-5 food items
- Vary meals — do NOT repeat the same meal on consecutive days
- Keep calories within ±150 kcal of target per day
- Hit protein target ±10g per day
- Use realistic, specific food names (e.g., "Grilled chicken breast" not just "chicken")
- Include a shopping list of all unique ingredients with quantities for the week
`;

  const result = await generateJSONWithFallback<GeneratedMealPlan>({
    userId,
    taskType: 'MEAL_PLAN',
    prompt
  });

  return {
    ...result.data,
    provider: result.provider,
    model: result.model
  };
}
