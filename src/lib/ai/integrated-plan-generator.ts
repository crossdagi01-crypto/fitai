/**
 * Integrated Plan Generator
 * Uses AI with exercise and recipe databases to generate personalized plans
 */

import { PrismaClient, User, UserProfile, DietaryPreference } from '@prisma/client';
import { promptEngine } from './advanced-prompt-engine';
import { generateJSONWithOpenRouter } from './providers/openrouter-provider';

const prisma = new PrismaClient();

interface MealPlanRequest {
  userId: string;
  weekNumber: number;
  startDate: Date;
  preferences?: {
    cuisines?: string[];
    maxCookTime?: number;
    mealCount?: number;
  };
}

interface TrainingPlanRequest {
  userId: string;
  programName: string;
  totalWeeks: number;
  startDate: Date;
}

export class IntegratedPlanGenerator {
  /**
   * Generate a personalized meal plan using AI and recipe database
   */
  async generateMealPlan(request: MealPlanRequest) {
    console.log('🍽️ Generating AI-powered meal plan...');

    // Get user with full profile
    const user = await prisma.user.findUnique({
      where: { id: request.userId },
      include: {
        profile: true,
        dietary: true
      }
    });

    if (!user) throw new Error('User not found');

    // Get relevant recipes from database
    const recipes = await this.getRelevantRecipes(user, request.preferences);

    // Generate AI prompt
    const prompt = await promptEngine.generatePrompt({
      user,
      category: 'MEAL_PLANNING',
      additionalContext: {
        weekNumber: request.weekNumber,
        startDate: request.startDate,
        availableRecipes: recipes.map((r) => ({
          id: r.id,
          name: r.name,
          cuisine: r.cuisine,
          mealType: r.mealType,
          calories: r.calories,
          proteinG: r.proteinG,
          carbsG: r.carbsG,
          fatG: r.fatG,
          prepTimeMin: r.prepTimeMin,
          cookTimeMin: r.cookTimeMin,
          dietaryTags: r.dietaryTags,
          ingredients: r.ingredients
        })),
        targetCalories: user.profile?.dynamicTdee || user.profile?.tdee || 2000,
        targetProtein: this.calculateProteinTarget(user.profile),
        targetCarbs: this.calculateCarbsTarget(user.profile),
        targetFat: this.calculateFatTarget(user.profile)
      }
    });

    // Call AI to generate meal plan using OpenRouter
    const aiResponse = await generateJSONWithOpenRouter<any>(
      `Generate a 7-day meal plan using the provided recipes. 

Requirements:
- Use ONLY recipes from the provided database
- Meet daily calorie target: ${user.profile?.dynamicTdee || 2000} kcal (±10%)
- Protein target: ${this.calculateProteinTarget(user.profile)}g
- Carbs target: ${this.calculateCarbsTarget(user.profile)}g
- Fat target: ${this.calculateFatTarget(user.profile)}g
- ${request.preferences?.mealCount || 3} meals per day
- Respect all dietary restrictions and allergies
- Provide variety across the week
- Include a shopping list

Return a JSON object with this structure:
{
  "days": [
    {
      "dayNumber": 1,
      "meals": [
        {
          "mealNumber": 1,
          "mealName": "Breakfast",
          "recipeId": "recipe-id-from-database",
          "recipeName": "Recipe Name",
          "servings": 1,
          "calories": 450,
          "proteinG": 25,
          "carbsG": 50,
          "fatG": 15
        }
      ],
      "totalCalories": 2000,
      "totalProteinG": 150,
      "totalCarbsG": 200,
      "totalFatG": 65
    }
  ],
  "shoppingList": {
    "proteins": ["chicken breast 1kg", "eggs 12"],
    "vegetables": ["broccoli 500g", "spinach 200g"],
    "grains": ["rice 1kg", "quinoa 500g"],
    "dairy": ["milk 1L", "yogurt 500g"],
    "other": ["olive oil", "spices"]
  },
  "weekSummary": {
    "avgDailyCalories": 2000,
    "avgDailyProtein": 150,
    "avgDailyCarbs": 200,
    "avgDailyFat": 65
  },
  "notes": "Any important notes or tips"
}`,
      {
        systemInstruction: prompt.systemPrompt,
        temperature: 0.7,
        maxTokens: 8192,
        taskType: 'MEAL_PLAN'
      }
    );

    // Parse AI response
    const mealPlanData = aiResponse.data;

    // Create meal plan in database
    const mealPlan = await this.saveMealPlan(user.id, request, mealPlanData);

    console.log('✅ Meal plan generated successfully');
    return mealPlan;
  }

  /**
   * Generate a personalized training plan using AI and exercise database
   */
  async generateTrainingPlan(request: TrainingPlanRequest) {
    console.log('💪 Generating AI-powered training plan...');

    // Get user with full profile
    const user = await prisma.user.findUnique({
      where: { id: request.userId },
      include: {
        profile: true
      }
    });

    if (!user) throw new Error('User not found');

    // Get relevant exercises from database
    const exercises = await this.getRelevantExercises(user);

    // Generate AI prompt
    const prompt = await promptEngine.generatePrompt({
      user,
      category: 'TRAINING_DESIGN',
      additionalContext: {
        programName: request.programName,
        totalWeeks: request.totalWeeks,
        startDate: request.startDate,
        availableExercises: exercises.map((e) => ({
          id: e.id,
          name: e.name,
          type: e.type,
          category: e.category,
          primaryMuscles: e.primaryMuscles,
          secondaryMuscles: e.secondaryMuscles,
          equipment: e.equipment,
          difficulty: e.difficulty,
          instructions: e.instructions,
          steps: e.steps,
          tips: e.tips
        }))
      }
    });

    // Call AI to generate training plan using OpenRouter
    const aiResponse = await generateJSONWithOpenRouter<any>(
      `Generate a ${request.totalWeeks}-week training program using the provided exercises.

Requirements:
- Use ONLY exercises from the provided database
- Match user's experience level: ${user.profile?.experience}
- Training days per week: ${user.profile?.trainingDaysPerWeek || 3}
- Available equipment: ${user.profile?.equipment?.join(', ') || 'All'}
- Workout location: ${user.profile?.workoutLocation}
- Target muscles: ${user.profile?.targetMuscles?.join(', ') || 'Full body'}
- Respect injuries/limitations: ${user.profile?.injuries || 'None'}
- Include progressive overload
- Balance muscle groups
- Include warm-up and cool-down

Return a JSON object with this structure:
{
  "programName": "${request.programName}",
  "weeks": [
    {
      "weekNumber": 1,
      "sessions": [
        {
          "dayOfWeek": 1,
          "sessionType": "Upper Body Strength",
          "durationMin": 60,
          "intensityLevel": "MODERATE",
          "warmupNotes": "5 min cardio + dynamic stretching",
          "exercises": [
            {
              "exerciseId": "exercise-id-from-database",
              "exerciseName": "Bench Press - Barbell",
              "sets": 4,
              "repsTarget": "8-10",
              "restSeconds": 90,
              "tempo": "2-0-2-0",
              "notes": "Focus on form",
              "orderIndex": 1
            }
          ],
          "cooldownNotes": "5 min stretching"
        }
      ]
    }
  ],
  "progressionPlan": "Increase weight by 2.5-5% when you can complete all sets with good form",
  "notes": "Any important program notes"
}`,
      {
        systemInstruction: prompt.systemPrompt,
        temperature: 0.7,
        maxTokens: 8192,
        taskType: 'TRAINING_PROGRAM'
      }
    );

    // Parse AI response
    const trainingPlanData = aiResponse.data;

    // Create training program in database
    const trainingProgram = await this.saveTrainingProgram(user.id, request, trainingPlanData);

    console.log('✅ Training plan generated successfully');
    return trainingProgram;
  }

  /**
   * Get relevant recipes based on user preferences
   */
  private async getRelevantRecipes(
    user: User & { profile?: UserProfile | null; dietary?: DietaryPreference | null },
    preferences?: any
  ) {
    const where: any = {
      isActive: true
    };

    // Filter by dietary restrictions
    if (user.dietary?.restrictions && user.dietary.restrictions.length > 0) {
      where.dietaryTags = {
        hasSome: user.dietary.restrictions
      };
    }

    // Filter by preferred cuisines
    if (preferences?.cuisines && preferences.cuisines.length > 0) {
      where.cuisine = {
        hasSome: preferences.cuisines
      };
    } else if (user.dietary?.cuisines && user.dietary.cuisines.length > 0) {
      where.cuisine = {
        hasSome: user.dietary.cuisines
      };
    }

    // Filter by cook time
    if (preferences?.maxCookTime) {
      where.cookTimeMin = {
        lte: preferences.maxCookTime
      };
    }

    // Get recipes
    const recipes = await prisma.recipe.findMany({
      where,
      take: 100, // Limit to avoid overwhelming the AI
      orderBy: {
        usageCount: 'desc' // Prefer popular recipes
      }
    });

    return recipes;
  }

  /**
   * Get relevant exercises based on user profile
   */
  private async getRelevantExercises(user: User & { profile?: UserProfile | null }) {
    const where: any = {
      isActive: true
    };

    // Filter by experience level
    if (user.profile?.experience) {
      where.difficulty = user.profile.experience;
    }

    // Filter by available equipment
    if (user.profile?.equipment && user.profile.equipment.length > 0) {
      where.equipment = {
        hasSome: user.profile.equipment
      };
    }

    // Filter by workout location
    if (user.profile?.workoutLocation) {
      where.workoutLocation = {
        has: user.profile.workoutLocation
      };
    }

    // Get exercises
    const exercises = await prisma.exercise.findMany({
      where,
      take: 200, // Provide variety
      orderBy: {
        usageCount: 'desc'
      }
    });

    return exercises;
  }

  /**
   * Calculate protein target based on user profile
   */
  private calculateProteinTarget(profile?: UserProfile | null): number {
    if (!profile?.weightKg) return 150;

    // 1.6-2.2g per kg for muscle gain/maintenance
    // 2.0-2.5g per kg for weight loss
    const multiplier = profile.goal === 'WEIGHT_LOSS' ? 2.2 : 1.8;
    return Math.round(profile.weightKg * multiplier);
  }

  /**
   * Calculate carbs target based on user profile
   */
  private calculateCarbsTarget(profile?: UserProfile | null): number {
    if (!profile?.dynamicTdee && !profile?.tdee) return 200;

    const tdee = profile.dynamicTdee || profile.tdee || 2000;
    const proteinCals = this.calculateProteinTarget(profile) * 4;
    const fatCals = this.calculateFatTarget(profile) * 9;
    const carbsCals = tdee - proteinCals - fatCals;

    return Math.round(carbsCals / 4);
  }

  /**
   * Calculate fat target based on user profile
   */
  private calculateFatTarget(profile?: UserProfile | null): number {
    if (!profile?.dynamicTdee && !profile?.tdee) return 65;

    const tdee = profile.dynamicTdee || profile.tdee || 2000;
    // 25-30% of calories from fat
    return Math.round((tdee * 0.27) / 9);
  }

  /**
   * Parse meal plan response from AI
   */
  private parseMealPlanResponse(response: string): any {
    try {
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found in response');

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.error('Failed to parse meal plan response:', error);
      throw new Error('Invalid meal plan format from AI', { cause: error });
    }
  }

  /**
   * Parse training plan response from AI
   */
  private parseTrainingPlanResponse(response: string): any {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found in response');

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.error('Failed to parse training plan response:', error);
      throw new Error('Invalid training plan format from AI', { cause: error });
    }
  }

  /**
   * Save meal plan to database
   */
  private async saveMealPlan(userId: string, request: MealPlanRequest, data: any) {
    return await prisma.mealPlan.create({
      data: {
        userId,
        weekNumber: request.weekNumber,
        startDate: request.startDate,
        status: 'PENDING_REVIEW',
        totalKcal: data.weekSummary?.avgDailyCalories,
        proteinG: data.weekSummary?.avgDailyProtein,
        carbsG: data.weekSummary?.avgDailyCarbs,
        fatG: data.weekSummary?.avgDailyFat,
        shoppingList: data.shoppingList,
        notes: data.notes,
        meals: {
          create: data.days.flatMap((day: any) =>
            day.meals.map((meal: any) => ({
              userId,
              dayNumber: day.dayNumber,
              mealNumber: meal.mealNumber,
              mealName: meal.mealName,
              totalKcal: meal.calories,
              proteinG: meal.proteinG,
              carbsG: meal.carbsG,
              fatG: meal.fatG,
              foods: {
                create: [
                  {
                    foodId: meal.recipeId,
                    foodName: meal.recipeName,
                    amountG: meal.servings * 100, // Approximate
                    calories: meal.calories,
                    proteinG: meal.proteinG,
                    carbsG: meal.carbsG,
                    fatG: meal.fatG
                  }
                ]
              }
            }))
          )
        }
      },
      include: {
        meals: {
          include: {
            foods: true
          }
        }
      }
    });
  }

  /**
   * Save training program to database
   */
  private async saveTrainingProgram(userId: string, request: TrainingPlanRequest, data: any) {
    return await prisma.trainingProgram.create({
      data: {
        userId,
        name: request.programName,
        goal: 'MUSCLE_GAIN', // Default, should be from user profile
        totalWeeks: request.totalWeeks,
        daysPerWeek: data.weeks[0]?.sessions.length || 3,
        startDate: request.startDate,
        status: 'pending_review',
        generalNotes: data.notes,
        sessions: {
          create: data.weeks.flatMap((week: any) =>
            week.sessions.map((session: any) => {
              const sessionDate = new Date(request.startDate);
              sessionDate.setDate(
                sessionDate.getDate() + (week.weekNumber - 1) * 7 + (session.dayOfWeek - 1)
              );

              return {
                userId,
                weekNumber: week.weekNumber,
                dayOfWeek: session.dayOfWeek,
                scheduledDate: sessionDate,
                sessionType: session.sessionType,
                durationMin: session.durationMin,
                intensityLevel: session.intensityLevel,
                warmupNotes: session.warmupNotes,
                cooldownNotes: session.cooldownNotes,
                exercises: {
                  create: session.exercises.map((ex: any) => ({
                    exerciseName: ex.exerciseName,
                    primaryMuscles: [], // Should be fetched from exercise DB
                    secondaryMuscles: [],
                    sets: ex.sets,
                    repsTarget: ex.repsTarget,
                    restSeconds: ex.restSeconds,
                    tempo: ex.tempo,
                    notes: ex.notes,
                    orderIndex: ex.orderIndex
                  }))
                }
              };
            })
          )
        }
      },
      include: {
        sessions: {
          include: {
            exercises: true
          }
        }
      }
    });
  }
}

export const planGenerator = new IntegratedPlanGenerator();
