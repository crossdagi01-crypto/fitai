-- Add enhanced fields to MealFood model for AI food scanner support
ALTER TABLE "MealFood" ADD COLUMN IF NOT EXISTS "amountUnit" TEXT;
ALTER TABLE "MealFood" ADD COLUMN IF NOT EXISTS "confidence" DOUBLE PRECISION;
ALTER TABLE "MealFood" ADD COLUMN IF NOT EXISTS "isCustom" BOOLEAN DEFAULT false;
