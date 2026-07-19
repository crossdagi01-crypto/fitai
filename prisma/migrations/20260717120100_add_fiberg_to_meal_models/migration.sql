-- Add fiberG field to MealPlan model for complete nutrition tracking
ALTER TABLE "MealPlan" ADD COLUMN IF NOT EXISTS "fiberG" DOUBLE PRECISION;

-- Add fiberG field to Meal model for complete nutrition tracking
ALTER TABLE "Meal" ADD COLUMN IF NOT EXISTS "fiberG" DOUBLE PRECISION;
