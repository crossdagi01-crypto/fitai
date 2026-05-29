/**
 * Integrated Adaptation Engine
 * Learns from both meal and training feedback to provide coordinated adjustments
 */

import { prisma } from '@/lib/prisma';
import { GoalType } from '@prisma/client';

export interface IntegratedFeedback {
  userId: string;
  weekNumber: number;

  // Nutrition feedback
  mealAdherence: number; // 0-100
  energyLevel: number; // 1-10
  hungerLevel: number; // 1-10
  digestiveIssues: boolean;

  // Training feedback
  trainingAdherence: number; // 0-100
  averageRPE: number; // 1-10
  recoveryScore: number; // 1-10
  injuryOrPain: boolean;

  // Progress metrics
  weightChange: number; // kg
  bodyFatChange?: number; // %
  strengthGains?: number; // %
  moodScore: number; // 1-10
}

export interface AdaptationRecommendations {
  nutritionAdjustments: {
    calorieChange: number;
    proteinChange: number;
    carbChange: number;
    fatChange: number;
    mealTimingAdjustments: string[];
  };
  trainingAdjustments: {
    volumeChange: number; // %
    intensityChange: number; // %
    frequencyChange: number; // days
    exerciseSwaps: Array<{ from: string; to: string; reason: string }>;
  };
  recoveryRecommendations: string[];
  priorityActions: string[];
  estimatedImpact: {
    weeklyWeightChange: number;
    energyImprovement: number;
    performanceImprovement: number;
  };
}

/**
 * Analyze integrated feedback and generate coordinated adaptations
 */
export async function analyzeIntegratedFeedback(
  feedback: IntegratedFeedback
): Promise<AdaptationRecommendations> {
  const user = await prisma.user.findUnique({
    where: { id: feedback.userId },
    include: { profile: true }
  });

  if (!user?.profile) {
    throw new Error('User profile not found');
  }

  const goal = user.profile.goal!;

  // Analyze nutrition adherence and outcomes
  const nutritionAnalysis = analyzeNutritionPerformance(feedback, goal);

  // Analyze training adherence and outcomes
  const trainingAnalysis = analyzeTrainingPerformance(feedback, goal);

  // Detect conflicts and synergies
  const integration = detectIntegrationIssues(nutritionAnalysis, trainingAnalysis, feedback);

  // Generate coordinated recommendations
  const recommendations = generateCoordinatedRecommendations(
    nutritionAnalysis,
    trainingAnalysis,
    integration,
    goal
  );

  // Save adaptation record
  await saveAdaptationRecord(feedback, recommendations);

  return recommendations;
}

/**
 * Analyze nutrition performance
 */
function analyzeNutritionPerformance(feedback: IntegratedFeedback, goal: GoalType): any {
  const analysis: any = {
    adherenceLevel:
      feedback.mealAdherence >= 80 ? 'high' : feedback.mealAdherence >= 60 ? 'moderate' : 'low',
    energyStatus:
      feedback.energyLevel >= 7 ? 'good' : feedback.energyLevel >= 5 ? 'moderate' : 'low',
    hungerStatus:
      feedback.hungerLevel <= 4 ? 'satisfied' : feedback.hungerLevel <= 7 ? 'moderate' : 'high',
    issues: [],
    strengths: []
  };

  // Identify issues
  if (feedback.mealAdherence < 60) {
    analysis.issues.push('Low meal adherence - plan may be too restrictive');
  }
  if (feedback.energyLevel < 5) {
    analysis.issues.push('Low energy levels - possible calorie deficit');
  }
  if (feedback.hungerLevel > 7) {
    analysis.issues.push('High hunger - insufficient food volume or protein');
  }
  if (feedback.digestiveIssues) {
    analysis.issues.push('Digestive issues - food intolerances or fiber imbalance');
  }

  // Identify strengths
  if (feedback.mealAdherence >= 80) {
    analysis.strengths.push('Excellent meal adherence');
  }
  if (feedback.energyLevel >= 7) {
    analysis.strengths.push('Good energy levels');
  }

  // Weight change analysis
  if (goal === 'WEIGHT_LOSS') {
    if (feedback.weightChange < -1) {
      analysis.issues.push('Weight loss too rapid - risk of muscle loss');
    } else if (feedback.weightChange >= 0 && feedback.mealAdherence >= 80) {
      analysis.issues.push('No weight loss despite adherence - calories too high');
    } else if (feedback.weightChange < 0 && feedback.weightChange >= -0.3) {
      analysis.strengths.push('Healthy weight loss rate');
    }
  } else if (goal === 'MUSCLE_GAIN') {
    if (feedback.weightChange > 0.5) {
      analysis.issues.push('Weight gain too rapid - excess fat gain likely');
    } else if (feedback.weightChange <= 0 && feedback.mealAdherence >= 80) {
      analysis.issues.push('No weight gain despite adherence - calories too low');
    } else if (feedback.weightChange > 0 && feedback.weightChange <= 0.3) {
      analysis.strengths.push('Optimal muscle gain rate');
    }
  }

  return analysis;
}

/**
 * Analyze training performance
 */
function analyzeTrainingPerformance(feedback: IntegratedFeedback, goal: GoalType): any {
  const analysis: any = {
    adherenceLevel:
      feedback.trainingAdherence >= 80
        ? 'high'
        : feedback.trainingAdherence >= 60
          ? 'moderate'
          : 'low',
    intensityStatus:
      feedback.averageRPE >= 8 ? 'high' : feedback.averageRPE >= 6 ? 'moderate' : 'low',
    recoveryStatus:
      feedback.recoveryScore >= 7 ? 'good' : feedback.recoveryScore >= 5 ? 'moderate' : 'poor',
    issues: [],
    strengths: []
  };

  // Identify issues
  if (feedback.trainingAdherence < 60) {
    analysis.issues.push('Low training adherence - program may be too demanding');
  }
  if (feedback.averageRPE > 9) {
    analysis.issues.push('Excessive training intensity - risk of overtraining');
  }
  if (feedback.recoveryScore < 5) {
    analysis.issues.push('Poor recovery - insufficient rest or nutrition');
  }
  if (feedback.injuryOrPain) {
    analysis.issues.push('Injury or pain reported - immediate attention needed');
  }

  // Identify strengths
  if (feedback.trainingAdherence >= 80) {
    analysis.strengths.push('Excellent training consistency');
  }
  if (feedback.recoveryScore >= 7) {
    analysis.strengths.push('Good recovery capacity');
  }
  if (feedback.strengthGains && feedback.strengthGains > 5) {
    analysis.strengths.push('Significant strength gains');
  }

  return analysis;
}

/**
 * Detect integration issues between nutrition and training
 */
function detectIntegrationIssues(
  nutritionAnalysis: any,
  trainingAnalysis: any,
  feedback: IntegratedFeedback
): any {
  const issues: string[] = [];
  const synergies: string[] = [];

  // Low energy + high training intensity = underfueling
  if (feedback.energyLevel < 5 && feedback.averageRPE > 8) {
    issues.push('CRITICAL: Underfueling - low energy with high training intensity');
  }

  // Poor recovery + high hunger = insufficient calories
  if (feedback.recoveryScore < 5 && feedback.hungerLevel > 7) {
    issues.push('Insufficient calories affecting recovery and hunger');
  }

  // Good adherence on both = synergy
  if (feedback.mealAdherence >= 80 && feedback.trainingAdherence >= 80) {
    synergies.push('Excellent adherence on both nutrition and training');
  }

  // Low energy + poor recovery = overtraining or undereating
  if (feedback.energyLevel < 5 && feedback.recoveryScore < 5) {
    issues.push('Possible overtraining or severe undereating');
  }

  // Good energy + good recovery = optimal state
  if (feedback.energyLevel >= 7 && feedback.recoveryScore >= 7) {
    synergies.push('Optimal energy and recovery state');
  }

  return { issues, synergies };
}

/**
 * Generate coordinated recommendations
 */
function generateCoordinatedRecommendations(
  nutritionAnalysis: any,
  trainingAnalysis: any,
  integration: any,
  goal: GoalType
): AdaptationRecommendations {
  const recommendations: AdaptationRecommendations = {
    nutritionAdjustments: {
      calorieChange: 0,
      proteinChange: 0,
      carbChange: 0,
      fatChange: 0,
      mealTimingAdjustments: []
    },
    trainingAdjustments: {
      volumeChange: 0,
      intensityChange: 0,
      frequencyChange: 0,
      exerciseSwaps: []
    },
    recoveryRecommendations: [],
    priorityActions: [],
    estimatedImpact: {
      weeklyWeightChange: 0,
      energyImprovement: 0,
      performanceImprovement: 0
    }
  };

  // Handle critical integration issues first
  if (
    integration.issues.includes('CRITICAL: Underfueling - low energy with high training intensity')
  ) {
    recommendations.nutritionAdjustments.calorieChange = 200;
    recommendations.nutritionAdjustments.carbChange = 30;
    recommendations.trainingAdjustments.intensityChange = -10;
    recommendations.priorityActions.push('URGENT: Increase calories and reduce training intensity');
    recommendations.recoveryRecommendations.push('Take 2-3 rest days this week');
  }

  // Nutrition adjustments based on goal and progress
  if (goal === 'WEIGHT_LOSS') {
    if (nutritionAnalysis.issues.includes('No weight loss despite adherence - calories too high')) {
      recommendations.nutritionAdjustments.calorieChange = -150;
      recommendations.nutritionAdjustments.carbChange = -20;
      recommendations.priorityActions.push('Reduce calories by 150 to restart fat loss');
    }
    if (nutritionAnalysis.issues.includes('Weight loss too rapid - risk of muscle loss')) {
      recommendations.nutritionAdjustments.calorieChange = 100;
      recommendations.nutritionAdjustments.proteinChange = 10;
      recommendations.priorityActions.push('Slow down weight loss to preserve muscle');
    }
  } else if (goal === 'MUSCLE_GAIN') {
    if (nutritionAnalysis.issues.includes('No weight gain despite adherence - calories too low')) {
      recommendations.nutritionAdjustments.calorieChange = 200;
      recommendations.nutritionAdjustments.carbChange = 35;
      recommendations.nutritionAdjustments.proteinChange = 5;
      recommendations.priorityActions.push('Increase calories to support muscle growth');
    }
    if (nutritionAnalysis.issues.includes('Weight gain too rapid - excess fat gain likely')) {
      recommendations.nutritionAdjustments.calorieChange = -100;
      recommendations.nutritionAdjustments.fatChange = -5;
      recommendations.priorityActions.push('Reduce calories to minimize fat gain');
    }
  }

  // Training adjustments based on recovery and performance
  if (trainingAnalysis.issues.includes('Poor recovery - insufficient rest or nutrition')) {
    recommendations.trainingAdjustments.volumeChange = -15;
    recommendations.recoveryRecommendations.push('Add one extra rest day per week');
    recommendations.recoveryRecommendations.push('Increase sleep to 8+ hours');
    recommendations.nutritionAdjustments.calorieChange += 100;
  }

  if (trainingAnalysis.issues.includes('Excessive training intensity - risk of overtraining')) {
    recommendations.trainingAdjustments.intensityChange = -15;
    recommendations.trainingAdjustments.volumeChange = -10;
    recommendations.priorityActions.push('Reduce training intensity to prevent overtraining');
  }

  if (trainingAnalysis.issues.includes('Injury or pain reported - immediate attention needed')) {
    recommendations.trainingAdjustments.volumeChange = -30;
    recommendations.priorityActions.push(
      'URGENT: Reduce training volume and consult healthcare provider'
    );
    recommendations.trainingAdjustments.exerciseSwaps.push({
      from: 'High-impact exercises',
      to: 'Low-impact alternatives',
      reason: 'Injury prevention and recovery'
    });
  }

  // Meal timing adjustments
  if (nutritionAnalysis.issues.includes('Low energy levels - possible calorie deficit')) {
    recommendations.nutritionAdjustments.mealTimingAdjustments.push(
      'Add pre-workout snack 1-2 hours before training'
    );
    recommendations.nutritionAdjustments.mealTimingAdjustments.push(
      'Increase carbs in meals before training'
    );
  }

  if (nutritionAnalysis.issues.includes('High hunger - insufficient food volume or protein')) {
    recommendations.nutritionAdjustments.proteinChange += 15;
    recommendations.nutritionAdjustments.mealTimingAdjustments.push(
      'Add high-volume, low-calorie vegetables to meals'
    );
    recommendations.nutritionAdjustments.mealTimingAdjustments.push(
      'Increase meal frequency to 4-5 meals per day'
    );
  }

  // Recovery recommendations
  if (trainingAnalysis.recoveryStatus === 'poor') {
    recommendations.recoveryRecommendations.push('Prioritize 8+ hours of sleep per night');
    recommendations.recoveryRecommendations.push('Add 10-15 minutes of stretching daily');
    recommendations.recoveryRecommendations.push('Consider adding magnesium supplement before bed');
  }

  // Estimate impact
  recommendations.estimatedImpact = {
    weeklyWeightChange: recommendations.nutritionAdjustments.calorieChange / 7700, // 7700 cal = 1kg
    energyImprovement: recommendations.nutritionAdjustments.calorieChange > 0 ? 1 : 0,
    performanceImprovement: recommendations.trainingAdjustments.volumeChange < 0 ? 1 : 0
  };

  return recommendations;
}

/**
 * Save adaptation record
 */
async function saveAdaptationRecord(
  feedback: IntegratedFeedback,
  recommendations: AdaptationRecommendations
): Promise<void> {
  // Get current meal plan
  const mealPlan = await prisma.mealPlan.findFirst({
    where: {
      userId: feedback.userId,
      weekNumber: feedback.weekNumber
    }
  });

  if (mealPlan) {
    // @ts-ignore - MealPlanAdaptation exists in schema but Prisma client may need regeneration
    await prisma.mealPlanAdaptation.create({
      data: {
        mealPlanId: mealPlan.id,
        adherenceScore: feedback.mealAdherence,
        weightChange: feedback.weightChange,
        energyLevel: feedback.energyLevel,
        moodScore: feedback.moodScore,
        macroAdjustment: {
          calories: recommendations.nutritionAdjustments.calorieChange,
          protein: recommendations.nutritionAdjustments.proteinChange,
          carbs: recommendations.nutritionAdjustments.carbChange,
          fat: recommendations.nutritionAdjustments.fatChange
        } as any,
        swapSuggestions: recommendations.nutritionAdjustments.mealTimingAdjustments as any
      }
    });
  }

  // Get current training program
  const trainingProgram = await prisma.trainingProgram.findFirst({
    where: {
      userId: feedback.userId,
      status: 'active'
    }
  });

  if (trainingProgram) {
    const session = await prisma.trainingSession.findFirst({
      where: {
        programId: trainingProgram.id,
        weekNumber: feedback.weekNumber
      }
    });

    if (session) {
      // @ts-ignore - TrainingAdaptation exists in schema but Prisma client may need regeneration
      await prisma.trainingAdaptation.create({
        data: {
          sessionId: session.id,
          performanceMetrics: {
            adherence: feedback.trainingAdherence,
            averageRPE: feedback.averageRPE,
            recoveryScore: feedback.recoveryScore
          } as any,
          analysis: {
            volumeChange: recommendations.trainingAdjustments.volumeChange,
            intensityChange: recommendations.trainingAdjustments.intensityChange
          } as any,
          recommendations: recommendations.trainingAdjustments.exerciseSwaps as any,
          feedback: recommendations.priorityActions.join('\n')
        }
      });
    }
  }
}

/**
 * Get adaptation history
 */
export async function getAdaptationHistory(userId: string, weeks: number = 4): Promise<any> {
  // @ts-ignore - MealPlanAdaptation exists in schema but Prisma client may need regeneration
  const mealAdaptations = await prisma.mealPlanAdaptation.findMany({
    where: {
      mealPlan: {
        userId
      }
    },
    include: {
      mealPlan: true
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: weeks
  });

  // @ts-ignore - TrainingAdaptation exists in schema but Prisma client may need regeneration
  const trainingAdaptations = await prisma.trainingAdaptation.findMany({
    where: {
      session: {
        userId
      }
    },
    include: {
      session: true
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: weeks
  });

  return {
    mealAdaptations,
    trainingAdaptations,
    totalAdaptations: mealAdaptations.length + trainingAdaptations.length
  };
}
