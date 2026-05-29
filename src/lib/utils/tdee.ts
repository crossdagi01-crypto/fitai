/**
 * TDEE Calculator — FitLife AI
 * Uses Mifflin-St Jeor equation for BMR, then applies activity multiplier
 */

export type Sex = 'MALE' | 'FEMALE';

export type ActivityLevel =
  | 'SEDENTARY'
  | 'LIGHTLY_ACTIVE'
  | 'MODERATELY_ACTIVE'
  | 'VERY_ACTIVE'
  | 'ATHLETE';

export type GoalType = 'HEALTHY' | 'MUSCLE_GAIN' | 'WEIGHT_LOSS' | 'WEIGHT_GAIN';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHTLY_ACTIVE: 1.375,
  MODERATELY_ACTIVE: 1.55,
  VERY_ACTIVE: 1.725,
  ATHLETE: 1.9
};

/**
 * Calculate BMR using Mifflin-St Jeor equation
 */
export function calculateBMR(weightKg: number, heightCm: number, age: number, sex: Sex): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'MALE' ? base + 5 : base - 161;
}

/**
 * Calculate Total Daily Energy Expenditure
 */
export function calculateTDEE(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: Sex,
  activityLevel: ActivityLevel
): number {
  const bmr = calculateBMR(weightKg, heightCm, age, sex);
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

/**
 * Calculate target calories based on goal
 */
export function calculateTargetCalories(tdee: number, goal: GoalType): number {
  switch (goal) {
    case 'WEIGHT_LOSS':
      return tdee - 400;
    case 'MUSCLE_GAIN':
      return tdee + 300;
    case 'WEIGHT_GAIN':
      return tdee + 500;
    case 'HEALTHY':
    default:
      return tdee;
  }
}

/**
 * Calculate protein target in grams
 */
export function calculateProteinTarget(
  weightKg: number,
  bodyFatPct: number | null,
  goal: GoalType
): number {
  const leanMass = bodyFatPct ? weightKg * (1 - bodyFatPct / 100) : weightKg * 0.8; // assume 20% body fat if unknown

  switch (goal) {
    case 'WEIGHT_LOSS':
      return Math.round(2.2 * leanMass);
    case 'MUSCLE_GAIN':
      return Math.round(1.8 * weightKg);
    case 'WEIGHT_GAIN':
    case 'HEALTHY':
    default:
      return Math.round(1.6 * weightKg);
  }
}

/**
 * Calculate full macro targets
 */
export function calculateMacros(
  weightKg: number,
  bodyFatPct: number | null,
  goal: GoalType,
  tdee: number
) {
  const calories = calculateTargetCalories(tdee, goal);
  const protein = calculateProteinTarget(weightKg, bodyFatPct, goal);
  const fatCalories = calories * 0.28; // 28% from fat
  const fat = Math.round(fatCalories / 9);
  const proteinCalories = protein * 4;
  const carbCalories = calories - proteinCalories - fatCalories;
  const carbs = Math.round(carbCalories / 4);

  return { calories, protein, fat, carbs };
}

/**
 * Calculate BMI
 */
export function calculateBMI(weightKg: number, heightCm: number): number {
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}
