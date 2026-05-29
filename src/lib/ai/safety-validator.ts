import type { GeneratedMealPlan } from './meal-plan-generator';

export interface SafetyValidationResult {
  passed: boolean;
  warnings: string[];
  blockers: string[];
}

const CALORIC_FLOOR_MALE = 1500;
const CALORIC_FLOOR_FEMALE = 1200;
const PROTEIN_MINIMUM_PER_KG = 0.8;

/**
 * Safety validation layer for AI-generated meal plans
 * Checks for dangerous caloric restrictions, low protein, allergen keywords
 */
export function validateMealPlanSafety(
  plan: GeneratedMealPlan,
  params: {
    sex: 'MALE' | 'FEMALE';
    weightKg: number;
    allergies: string[];
    goal: string;
  }
): SafetyValidationResult {
  const warnings: string[] = [];
  const blockers: string[] = [];

  const caloricFloor = params.sex === 'MALE' ? CALORIC_FLOOR_MALE : CALORIC_FLOOR_FEMALE;

  // 1. Caloric floor check
  if (plan.totalKcal < caloricFloor) {
    blockers.push(
      `Plan calories (${plan.totalKcal} kcal) fall below the safe minimum of ${caloricFloor} kcal for ${params.sex.toLowerCase()}s`
    );
  } else if (plan.totalKcal < caloricFloor + 200) {
    warnings.push(
      `Calories are close to the safe minimum — consider increasing to ${caloricFloor + 200}+ kcal`
    );
  }

  // 2. Protein minimum check
  const proteinMinimum = PROTEIN_MINIMUM_PER_KG * params.weightKg;
  if (plan.proteinG < proteinMinimum) {
    warnings.push(
      `Protein (${plan.proteinG}g) is below the WHO minimum of ${proteinMinimum.toFixed(0)}g for ${params.weightKg}kg`
    );
  }

  // 3. Allergen keyword check in food names
  if (params.allergies.length > 0) {
    const allergenKeywords: Record<string, string[]> = {
      nut: ['almond', 'walnut', 'cashew', 'peanut', 'pecan', 'hazelnut', 'pistachio', 'nut'],
      shellfish: ['shrimp', 'prawn', 'crab', 'lobster', 'shellfish', 'scallop', 'clam', 'oyster'],
      gluten: ['wheat', 'bread', 'pasta', 'flour', 'barley', 'rye', 'oat', 'gluten'],
      dairy: ['milk', 'cheese', 'butter', 'cream', 'yogurt', 'lactose', 'whey'],
      egg: ['egg', 'mayonnaise', 'mayo'],
      soy: ['soy', 'tofu', 'edamame', 'miso', 'tempeh'],
      fish: ['salmon', 'tuna', 'cod', 'tilapia', 'bass', 'trout', 'fish', 'anchovy']
    };

    for (const meal of plan.meals) {
      for (const food of meal.foods) {
        const foodLower = food.foodName.toLowerCase();
        for (const allergy of params.allergies) {
          const allergyLower = allergy.toLowerCase();
          const keywords = allergenKeywords[allergyLower] || [allergyLower];
          if (keywords.some((kw) => foodLower.includes(kw))) {
            blockers.push(
              `Potential allergen: "${food.foodName}" may contain ${allergy} (Day ${meal.dayNumber}, ${meal.mealName})`
            );
          }
        }
      }
    }
  }

  // 4. Extreme caloric excess check (>5000 kcal)
  if (plan.totalKcal > 5000) {
    warnings.push(
      `Very high calorie plan (${plan.totalKcal} kcal) — ensure this matches a high-intensity athletic goal`
    );
  }

  // 5. Fat minimum (15% of calories = essential fats)
  const fatMinGrams = (plan.totalKcal * 0.15) / 9;
  if (plan.fatG < fatMinGrams) {
    warnings.push(
      `Fat content (${plan.fatG}g) may be too low — essential fatty acids require at least ${fatMinGrams.toFixed(0)}g`
    );
  }

  return {
    passed: blockers.length === 0,
    warnings,
    blockers
  };
}
