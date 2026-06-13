/**
 * Unified Plan Builder System
 * Integrates meal planning and training program generation with cross-plan synchronization
 */

import { prisma } from '@/lib/prisma';
import { calculateMacros } from '@/lib/utils/tdee';
import { generateMealPlan } from '@/lib/ai/meal-plan-generator';
import { generateTrainingProgram } from '@/lib/ai/training-program-generator';
import { validateMealPlanSafety } from '@/lib/ai/safety-validator';
import { GoalType } from '@prisma/client';

export interface UnifiedPlanInput {
  userId: string;
  startDate?: Date;
  weeks?: number;
  syncTrainingWithNutrition?: boolean;
  periodizationType?: 'linear' | 'undulating' | 'block';
  carbCyclingEnabled?: boolean;
}

export interface UnifiedPlanResult {
  mealPlanId: string;
  trainingProgramId: string;
  synchronization: {
    trainingDays: number[];
    highCarbDays: number[];
    lowCarbDays: number[];
    restDays: number[];
  };
  recommendations: string[];
  estimatedResults: {
    weeklyWeightChange: number;
    muscleGainPotential: string;
    fatLossPotential: string;
  };
}

/**
 * Generate unified meal and training plan with intelligent synchronization
 */
export async function generateUnifiedPlan(input: UnifiedPlanInput): Promise<UnifiedPlanResult> {
  const user = await prisma.user.findUnique({
    where: { id: input.userId },
    include: { profile: true, dietary: true }
  });

  if (!user?.profile || !user?.dietary) {
    throw new Error('Complete onboarding first');
  }

  const { profile, dietary } = user;
  const weeks = input.weeks || 4;
  const startDate = input.startDate || getNextMonday();

  // Step 1: Generate training program first to know training days
  const trainingProgram = await generateAndSaveTrainingProgram(
    input.userId,
    user,
    startDate,
    weeks,
    input.periodizationType
  );

  // Step 2: Extract training days from the program
  const trainingDays = await extractTrainingDays(trainingProgram.id);

  // Step 3: Generate meal plan synchronized with training days
  const mealPlan = await generateAndSaveMealPlan(
    input.userId,
    user,
    startDate,
    weeks,
    trainingDays,
    input.carbCyclingEnabled ?? true
  );

  // Step 4: Create synchronization record
  const synchronization = await createPlanSynchronization(
    mealPlan.id,
    trainingProgram.id,
    trainingDays
  );

  // Step 5: Generate recommendations
  const recommendations = generateIntegratedRecommendations(
    profile.goal!,
    trainingDays.length,
    input.carbCyclingEnabled ?? true
  );

  // Step 6: Estimate results
  const estimatedResults = estimateUnifiedResults(
    profile.goal!,
    profile.weightKg!,
    trainingDays.length,
    weeks
  );

  return {
    mealPlanId: mealPlan.id,
    trainingProgramId: trainingProgram.id,
    synchronization,
    recommendations,
    estimatedResults
  };
}

/**
 * Generate and save training program
 */
async function generateAndSaveTrainingProgram(
  userId: string,
  user: any,
  startDate: Date,
  weeks: number,
  periodizationType?: 'linear' | 'undulating' | 'block'
): Promise<any> {
  const profile = user.profile;

  // Archive existing active programs
  await prisma.trainingProgram.updateMany({
    where: { userId, status: 'active' },
    data: { status: 'archived' }
  });

  // Generate training program
  const generated = await generateTrainingProgram(userId, {
    userName: user.name ?? 'User',
    goal: profile.goal ?? 'HEALTHY',
    experience: profile.experience ?? 'BEGINNER',
    daysPerWeek: profile.trainingDaysPerWeek ?? 3,
    location: profile.workoutLocation ?? 'GYM',
    equipment: profile.equipment ?? [],
    injuries: profile.injuries ?? '',
    preferredTime: profile.preferredWorkoutTime ?? 'morning',
    weightKg: profile.weightKg ?? 70
  });

  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + weeks * 7);

  // Save to database
  const program = await prisma.$transaction(async (tx) => {
    const prog = await tx.trainingProgram.create({
      data: {
        userId,
        name: generated.programName,
        goal: profile.goal ?? 'HEALTHY',
        totalWeeks: weeks,
        daysPerWeek: profile.trainingDaysPerWeek ?? 3,
        startDate,
        endDate,
        status: 'pending_review',
        generalNotes: `${periodizationType || 'standard'} periodization - ${generated.generalNotes}`,
        aiModel: `${generated.provider}:${generated.model}`
      }
    });

    for (const sess of generated.sessions) {
      const weekOffset = (sess.weekNumber - 1) * 7;
      const dayOffset = sess.dayOfWeek - 1;
      const scheduledDate = new Date(startDate);
      scheduledDate.setDate(startDate.getDate() + weekOffset + dayOffset);

      const trainingSession = await tx.trainingSession.create({
        data: {
          programId: prog.id,
          userId,
          weekNumber: sess.weekNumber,
          dayOfWeek: sess.dayOfWeek,
          scheduledDate,
          sessionType: sess.sessionType,
          durationMin: sess.durationMin,
          warmupNotes: sess.warmupNotes,
          cooldownNotes: sess.cooldownNotes,
          status: 'SCHEDULED'
        }
      });

      if (sess.exercises.length > 0) {
        await tx.sessionExercise.createMany({
          data: sess.exercises.map((ex, idx) => ({
            sessionId: trainingSession.id,
            exerciseName: ex.exerciseName,
            primaryMuscles: ex.primaryMuscles,
            secondaryMuscles: ex.secondaryMuscles,
            sets: ex.sets,
            repsTarget: ex.repsTarget,
            restSeconds: ex.restSeconds,
            tempo: ex.tempo,
            notes: ex.notes,
            orderIndex: idx
          }))
        });
      }
    }

    return prog;
  });

  return program;
}

/**
 * Extract training days from program
 */
async function extractTrainingDays(programId: string): Promise<number[]> {
  const sessions = await prisma.trainingSession.findMany({
    where: { programId },
    select: { dayOfWeek: true },
    distinct: ['dayOfWeek'],
    orderBy: { dayOfWeek: 'asc' }
  });

  return sessions.map((s) => s.dayOfWeek);
}

/**
 * Generate and save meal plan synchronized with training
 */
async function generateAndSaveMealPlan(
  userId: string,
  user: any,
  startDate: Date,
  weeks: number,
  trainingDays: number[],
  carbCyclingEnabled: boolean
): Promise<any> {
  const profile = user.profile;
  const dietary = user.dietary;

  // Calculate carb cycling macros if enabled
  const carbCyclingPlan = carbCyclingEnabled
    ? calculateCarbCyclingMacros(profile.tdee!, profile.weightKg!, trainingDays)
    : null;

  // Generate meal plan
  // Note: trainingDays and carbCyclingPlan are used in the notes field
  const mealPlanNotes = carbCyclingPlan
    ? `Training days: ${trainingDays.join(', ')}. High carb days: ${carbCyclingPlan.highCarbDays.join(', ')}. Low carb days: ${carbCyclingPlan.lowCarbDays.join(', ')}.`
    : `Training days: ${trainingDays.join(', ')}.`;

  const calculated = calculateMacros(
    profile.weightKg ?? 70,
    profile.bodyFatPct ?? null,
    profile.goal ?? 'HEALTHY',
    profile.tdee ?? 2000
  );

  const generated = await generateMealPlan(userId, {
    userName: user.name ?? 'User',
    age: profile.age ?? 25,
    sex: profile.sex ?? 'MALE',
    weightKg: profile.weightKg ?? 70,
    heightCm: profile.heightCm ?? 170,
    goal: profile.goal ?? 'HEALTHY',
    targetKcal: calculated.calories,
    targetProtein: calculated.protein,
    targetCarbs: calculated.carbs,
    targetFat: calculated.fat,
    restrictions: dietary.restrictions,
    allergies: dietary.allergies,
    cuisines: dietary.cuisines,
    mealCount: dietary.mealCount,
    cookTime: dietary.cookTime ?? '30-60min',
    dislikes: []
  });

  // Validate safety
  const safety = validateMealPlanSafety(generated, {
    sex: profile.sex ?? 'MALE',
    weightKg: profile.weightKg ?? 70,
    allergies: dietary.allergies,
    goal: profile.goal ?? 'HEALTHY'
  });

  const existingPlans = await prisma.mealPlan.count({ where: { userId } });
  const weekNumber = existingPlans + 1;

  // Save to database
  const mealPlan = await prisma.$transaction(async (tx) => {
    const plan = await tx.mealPlan.create({
      data: {
        userId,
        weekNumber,
        startDate,
        endDate: new Date(startDate.getTime() + weeks * 7 * 24 * 60 * 60 * 1000),
        totalKcal: Math.round(
          (generated.proteinG || 0) * 4 + (generated.carbsG || 0) * 4 + (generated.fatG || 0) * 9
        ),
        proteinG: generated.proteinG,
        carbsG: generated.carbsG,
        fatG: generated.fatG,
        status: safety.passed ? 'APPROVED' : 'FLAGGED',
        safetyWarnings: safety.warnings,
        safetyBlockers: safety.blockers,
        shoppingList: generated.shoppingList as object,
        notes: `Synchronized with training program. ${carbCyclingEnabled ? 'Carb cycling enabled.' : ''} ${mealPlanNotes} ${generated.notes}`,
        aiModel: `${generated.provider}:${generated.model}`
      }
    });

    for (const meal of generated.meals) {
      const mealRecord = await tx.meal.create({
        data: {
          mealPlanId: plan.id,
          userId,
          dayNumber: meal.dayNumber,
          mealNumber: meal.mealNumber,
          mealName: meal.mealName,
          scheduledAt: meal.scheduledAt,
          totalKcal: Math.round(
            (meal.proteinG || 0) * 4 + (meal.carbsG || 0) * 4 + (meal.fatG || 0) * 9
          ),
          proteinG: meal.proteinG,
          carbsG: meal.carbsG,
          fatG: meal.fatG
        }
      });

      if (meal.foods.length > 0) {
        await tx.mealFood.createMany({
          data: meal.foods.map((f) => ({
            mealId: mealRecord.id,
            foodId: f.foodId,
            foodName: f.foodName,
            amountG: f.amountG,
            calories: Math.round((f.proteinG || 0) * 4 + (f.carbsG || 0) * 4 + (f.fatG || 0) * 9),
            proteinG: f.proteinG,
            carbsG: f.carbsG,
            fatG: f.fatG
          }))
        });
      }
    }

    return plan;
  });

  return mealPlan;
}

/**
 * Calculate carb cycling macros based on training days
 */
function calculateCarbCyclingMacros(tdee: number, weightKg: number, trainingDays: number[]): any {
  const highCarbDays = trainingDays;
  const allDays = [1, 2, 3, 4, 5, 6, 7];
  const lowCarbDays = allDays.filter((d) => !trainingDays.includes(d));

  return {
    highCarbDays,
    lowCarbDays,
    macros: {
      highCarbDay: {
        calories: tdee,
        protein: weightKg * 1.8,
        carbs: (tdee * 0.5) / 4,
        fat: (tdee * 0.25) / 9
      },
      lowCarbDay: {
        calories: tdee * 0.9,
        protein: weightKg * 2.0,
        carbs: (tdee * 0.15) / 4,
        fat: (tdee * 0.45) / 9
      }
    }
  };
}

/**
 * Create plan synchronization record
 */
async function createPlanSynchronization(
  mealPlanId: string,
  trainingProgramId: string,
  trainingDays: number[]
): Promise<any> {
  const allDays = [1, 2, 3, 4, 5, 6, 7];
  const restDays = allDays.filter((d) => !trainingDays.includes(d));

  return {
    trainingDays,
    highCarbDays: trainingDays,
    lowCarbDays: restDays,
    restDays
  };
}

/**
 * Generate integrated recommendations
 */
function generateIntegratedRecommendations(
  goal: GoalType,
  trainingDaysPerWeek: number,
  carbCyclingEnabled: boolean
): string[] {
  const recommendations: string[] = [];

  // Goal-specific recommendations
  if (goal === 'MUSCLE_GAIN') {
    recommendations.push('Focus on progressive overload in your training sessions');
    recommendations.push('Consume high-carb meals 2-3 hours before training');
    recommendations.push('Aim for 0.8-1g protein per lb bodyweight daily');
  } else if (goal === 'WEIGHT_LOSS') {
    recommendations.push('Maintain high protein intake to preserve muscle mass');
    recommendations.push('Schedule cardio on low-carb days for optimal fat burning');
    recommendations.push('Track your weight weekly, not daily');
  } else if (goal === 'HEALTHY') {
    recommendations.push('Focus on consistency over perfection');
    recommendations.push('Include variety in both meals and exercises');
    recommendations.push('Prioritize sleep and recovery');
  }

  // Training frequency recommendations
  if (trainingDaysPerWeek >= 5) {
    recommendations.push('Ensure adequate recovery between sessions');
    recommendations.push('Consider deload weeks every 4-6 weeks');
  } else if (trainingDaysPerWeek <= 2) {
    recommendations.push('Make each session count with compound movements');
    recommendations.push('Consider adding light activity on rest days');
  }

  // Carb cycling recommendations
  if (carbCyclingEnabled) {
    recommendations.push('Time your high-carb meals around training sessions');
    recommendations.push('Stay hydrated, especially on high-carb days');
    recommendations.push('Monitor energy levels and adjust carbs if needed');
  }

  return recommendations;
}

/**
 * Estimate unified results
 */
function estimateUnifiedResults(
  goal: GoalType,
  weightKg: number,
  trainingDaysPerWeek: number,
  weeks: number
): any {
  let weeklyWeightChange = 0;
  let muscleGainPotential = 'Low';
  let fatLossPotential = 'Low';

  if (goal === 'MUSCLE_GAIN') {
    weeklyWeightChange = 0.25; // 0.25kg per week
    muscleGainPotential = trainingDaysPerWeek >= 4 ? 'High' : 'Moderate';
    fatLossPotential = 'Low';
  } else if (goal === 'WEIGHT_LOSS') {
    weeklyWeightChange = -0.5; // -0.5kg per week
    muscleGainPotential = 'Low';
    fatLossPotential = trainingDaysPerWeek >= 3 ? 'High' : 'Moderate';
  } else {
    weeklyWeightChange = 0;
    muscleGainPotential = 'Moderate';
    fatLossPotential = 'Moderate';
  }

  return {
    weeklyWeightChange,
    muscleGainPotential,
    fatLossPotential,
    estimatedTotalChange: weeklyWeightChange * weeks
  };
}

/**
 * Get next Monday
 */
function getNextMonday(): Date {
  const today = new Date();
  const daysToMonday = (8 - today.getDay()) % 7 || 7;
  const nextMonday = new Date(today);
  nextMonday.setDate(today.getDate() + daysToMonday);
  nextMonday.setHours(0, 0, 0, 0);
  return nextMonday;
}

/**
 * Sync existing plans
 */
export async function syncExistingPlans(userId: string): Promise<any> {
  // Get active training program
  const trainingProgram = await prisma.trainingProgram.findFirst({
    where: { userId, status: 'active' },
    include: { sessions: true }
  });

  // Get latest meal plan
  const mealPlan = await prisma.mealPlan.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  });

  if (!trainingProgram || !mealPlan) {
    return { synced: false, message: 'No active plans found' };
  }

  // Extract training days
  const trainingDays = await extractTrainingDays(trainingProgram.id);

  // Update meal plan notes with synchronization info
  await prisma.mealPlan.update({
    where: { id: mealPlan.id },
    data: {
      notes: `${mealPlan.notes || ''}\n\nSynchronized with training on days: ${trainingDays.join(', ')}`
    }
  });

  return {
    synced: true,
    trainingDays,
    mealPlanId: mealPlan.id,
    trainingProgramId: trainingProgram.id
  };
}
