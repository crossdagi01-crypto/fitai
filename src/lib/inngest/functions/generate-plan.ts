/**
 * FitLife AI — Background Plan Generation Job (Inngest)
 *
 * Moves AI plan generation off the synchronous HTTP request path.
 * Handles: meal plans + training programs with retries and notifications.
 *
 * Flow:
 *   1. POST /api/coach/generate-plan → enqueue event → return { jobId }
 *   2. Inngest picks up event (with automatic retry on failure)
 *   3. Step 1: Call AI provider (OpenRouter → Gemini fallback)
 *   4. Step 2: Save plan to DB
 *   5. Step 3: Send email notification + cache invalidation
 *   6. Client polls GET /api/coach/job-status/[jobId] for result
 */

import { inngest } from '../client';
import { prisma } from '@/lib/prisma';
import { generateJSONWithFallback } from '@/lib/ai/ai-service';
import { setJobStatus, invalidateUser } from '@/lib/cache';
import { sendPlanReadyEmail } from '@/lib/email';
import { logger } from '@/lib/logger';

// ─────────────────────────────────────────────────────────
// YouTube helper (shared with original route)
// ─────────────────────────────────────────────────────────

async function fetchYouTubeVideoId(query: string): Promise<string | null> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%3D%3D`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9'
      },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────
// AI Response Types
// ─────────────────────────────────────────────────────────

interface AiFoodItem {
  foodId?: string;
  foodName?: string;
  amountG?: number;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
}

interface AiMealItem {
  mealNumber?: number;
  mealName?: string;
  scheduledAt?: string;
  totalKcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  foods?: AiFoodItem[];
  dayNumber?: number;
}

interface AiExerciseItem {
  exerciseName?: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  sets?: number;
  repsTarget?: string;
  restSeconds?: number;
  tempo?: string;
  notes?: string;
}

interface AiSessionItem {
  weekNumber?: number;
  dayOfWeek?: number;
  sessionType?: string;
  durationMin?: number;
  intensityLevel?: string;
  estimatedKcalBurn?: number;
  warmupNotes?: string;
  cooldownNotes?: string;
  exercises?: AiExerciseItem[];
}

interface AiMealPlanResponse {
  totalKcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatG?: number;
  shoppingList?: string[];
  notes?: string;
  days?: NormalizedDay[];
  meals?: AiMealItem[];
}

interface AiTrainingResponse {
  programName?: string;
  generalNotes?: string;
  sessions?: AiSessionItem[];
}

// ─────────────────────────────────────────────────────────
// Meal Plan Normalizer
// ─────────────────────────────────────────────────────────

interface NormalizedDay {
  dayNumber: number;
  totalKcal: number;
  meals: Array<AiMealItem>;
}

function normalizeMealPlanResponse(generated: AiMealPlanResponse): NormalizedDay[] {
  if (Array.isArray(generated?.days)) return generated.days;
  if (Array.isArray(generated?.meals)) {
    const dayMap = new Map<number, NormalizedDay>();
    for (const meal of generated.meals) {
      const dn = meal.dayNumber ?? 1;
      if (!dayMap.has(dn)) dayMap.set(dn, { dayNumber: dn, totalKcal: 0, meals: [] });
      dayMap.get(dn)!.meals.push(meal);
      dayMap.get(dn)!.totalKcal += meal.totalKcal ?? 0;
    }
    return Array.from(dayMap.values()).toSorted((a, b) => a.dayNumber - b.dayNumber);
  }
  if (Array.isArray(generated)) return generated;
  return [];
}

// ─────────────────────────────────────────────────────────
// Inngest Function
// ─────────────────────────────────────────────────────────

export const generatePlanJob = inngest.createFunction(
  {
    id: 'generate-fitness-plan',
    name: 'Generate Fitness Plan',
    retries: 3, // Automatic retry with exponential backoff
    throttle: {
      limit: 10,
      period: '1m' // Max 10 concurrent plan generations per minute globally
    },
    // Inngest v3/v4 triggers are defined directly within the configuration object
    triggers: [{ event: 'fitlife/plan.generate' }]
  },
  async ({ event, step }) => {
    const { userId, planType, durationWeeks, jobId } = event.data;
    const timer = logger.startTimer('inngest:generate-plan', { userId, planType, durationWeeks });

    // Mark job as processing
    await setJobStatus(jobId, {
      status: 'processing',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    try {
      // ── Step 1: Fetch user context ──────────────────────
      const user = await step.run('fetch-user-context', async () => {
        const u = await prisma.user.findUnique({
          where: { id: userId, deletedAt: null },
          include: { profile: true, dietary: true }
        });
        if (!u || !u.profile) throw new Error('User profile not found');
        return u;
      });

      // ── Step 2: Build AI prompt ─────────────────────────
      const aiResult = await step.run('call-ai-provider', async () => {
        const profile = user.profile!;
        const dietary = user.dietary;

        // Fetch gym details if selected
        let gymInfo = '';
        if (profile.selectedGymId) {
          const gym = await prisma.gym.findUnique({
            where: { id: profile.selectedGymId }
          });
          if (gym && gym.isActive) {
            gymInfo = `\nThe user trains at a gym named "${gym.name}" (Address: ${gym.address}) with the following equipment available: ${gym.amenities.join(', ') || 'Standard gym equipment'}. Prioritize workout routines using this equipment.`;
          }
        }

        // Fetch food provider details if selected
        let cafeInfo = '';
        if (profile.selectedFoodProviderId) {
          const fp = await prisma.foodProvider.findUnique({
            where: { id: profile.selectedFoodProviderId }
          });
          if (fp && fp.isActive && fp.menuHighlights) {
            const highlights = fp.menuHighlights as Array<{
              name: string;
              price?: string;
              kcal?: number;
              protein?: number;
              carbs?: number;
              fat?: number;
            }>;
            if (highlights && highlights.length > 0) {
              const itemsDesc = highlights
                .map(
                  (item) =>
                    `${item.name} (${item.kcal ? item.kcal : '?'} kcal, P: ${item.protein ?? '?'}g, C: ${item.carbs ?? '?'}g, F: ${item.fat ?? '?'}g)`
                )
                .join(', ');
              cafeInfo = `\nThe user eats at a cafe named "${fp.name}" (Address: ${fp.address}) which offers the following menu highlights: ${itemsDesc}. Focus meal planning recommendations on these items where possible.`;
            }
          }
        }

        const customPrompt = await prisma.systemPromptTemplate.findFirst({
          where: {
            category: planType === 'meal' ? 'MEAL_PLANNING' : 'TRAINING_DESIGN',
            isActive: true
          },
          orderBy: { priority: 'desc' }
        });

        if (planType === 'meal') {
          const targetKcal = profile.tdee ?? 2000;
          const targetProtein = Math.round((profile.weightKg ?? 70) * 1.8);
          const targetCarbs = Math.round((targetKcal * 0.45) / 4);
          const targetFat = Math.round((targetKcal * 0.28) / 9);
          const mealCount = dietary?.mealCount ?? 3;
          const totalDays = durationWeeks * 7;

          const dbRecipes = await prisma.recipe.findMany({
            where: { isActive: true },
            take: 20,
            select: {
              id: true,
              name: true,
              cuisine: true,
              mealType: true,
              calories: true,
              proteinG: true,
              carbsG: true,
              fatG: true
            }
          });

          const prompt = `You are an elite clinical nutritionist. Generate a ${durationWeeks}-week Meal Plan for client "${user.name || 'Client'}" (goal: ${profile.goal ?? 'HEALTHY'}).
Total days: ${totalDays}. Daily targets: ${targetKcal} kcal | Protein: ${targetProtein}g | Carbs: ${targetCarbs}g | Fat: ${targetFat}g.
Meal frequency: ${mealCount} per day. Restrictions: ${dietary?.restrictions?.join(', ') || 'None'}. Allergies: ${dietary?.allergies?.join(', ') || 'None'}.
DB recipes to reference: ${JSON.stringify(dbRecipes.slice(0, 15))}.${cafeInfo}
Return ONLY valid JSON in this exact schema:
{"totalKcal":${targetKcal},"proteinG":${targetProtein},"carbsG":${targetCarbs},"fatG":${targetFat},"shoppingList":["<ingredient>"],"notes":"<summary>","days":[{"dayNumber":1,"totalKcal":0,"meals":[{"mealNumber":1,"mealName":"Breakfast","scheduledAt":"08:00","totalKcal":0,"proteinG":0,"carbsG":0,"fatG":0,"foods":[{"foodId":"slug","foodName":"Name","amountG":100,"calories":200,"proteinG":20,"carbsG":30,"fatG":5}]}]}]}`;

          let systemPromptOverride = customPrompt?.basePrompt;
          if (systemPromptOverride) {
            systemPromptOverride = systemPromptOverride
              .replace(/{dailyCalories}/g, String(targetKcal))
              .replace(/{protein}/g, String(targetProtein))
              .replace(/{carbs}/g, String(targetCarbs))
              .replace(/{fat}/g, String(targetFat))
              .replace(/{mealCount}/g, String(mealCount));
            if (cafeInfo) {
              systemPromptOverride += `\n${cafeInfo}`;
            }
          }

          return generateJSONWithFallback<AiMealPlanResponse>(
            { userId, taskType: 'MEAL_PLAN', prompt },
            { systemPromptOverride, maxTokens: 12000 }
          );
        } else {
          const totalDays = durationWeeks * 7;
          const dbExercises = await prisma.exercise.findMany({
            where: { isActive: true },
            take: 25,
            select: { id: true, name: true, type: true, primaryMuscles: true, difficulty: true }
          });

          const prompt = `You are an elite strength coach. Generate a ${durationWeeks}-week training program for "${user.name || 'Client'}" (goal: ${profile.goal ?? 'HEALTHY'}, experience: ${profile.experience ?? 'INTERMEDIATE'}, location: ${profile.workoutLocation ?? 'GYM'}).${gymInfo}
DB exercises: ${JSON.stringify(dbExercises.slice(0, 20))}.
Return ONLY valid JSON:
{"programName":"<name>","generalNotes":"<philosophy>","sessions":[{"weekNumber":1,"dayOfWeek":1,"sessionType":"PUSH","durationMin":60,"intensityLevel":"MODERATE","estimatedKcalBurn":350,"warmupNotes":"5 min","cooldownNotes":"5 min","exercises":[{"exerciseName":"Bench Press","primaryMuscles":["CHEST"],"secondaryMuscles":["TRICEPS"],"sets":4,"repsTarget":"8-12","restSeconds":90,"tempo":"3-0-1-0","notes":"Keep elbows at 45°"}]}]}`;

          let systemPromptOverride = customPrompt?.basePrompt;
          if (systemPromptOverride) {
            systemPromptOverride = systemPromptOverride
              .replace(/{goal}/g, profile.goal ?? 'HEALTHY')
              .replace(/{experience}/g, profile.experience ?? 'INTERMEDIATE')
              .replace(/{trainingDaysPerWeek}/g, String(profile.trainingDaysPerWeek ?? 3))
              .replace(/{equipment}/g, profile.equipment?.join(', ') || 'Standard gym')
              .replace(/{workoutLocation}/g, profile.workoutLocation ?? 'GYM')
              .replace(/{repsTarget}/g, '8-12')
              .replace(/{injuries}/g, profile.injuries ?? 'None');
            if (gymInfo) {
              systemPromptOverride += `\n${gymInfo}`;
            }
          }

          return generateJSONWithFallback<AiTrainingResponse>(
            { userId, taskType: 'TRAINING_PROGRAM', prompt },
            { systemPromptOverride, maxTokens: 12000 }
          );
        }
      });

      // ── Step 3: Fetch YouTube videos (non-blocking, best-effort) ──
      const youtubeMap = await step.run('fetch-youtube-videos', async () => {
        const map: Record<string, string | null> = {};
        if (planType === 'meal') {
          const days = normalizeMealPlanResponse(aiResult.data as any);
          const names = Array.from(
            new Set(days.flatMap((d) => d.meals.map((m) => m.foods?.[0]?.foodName)).filter(Boolean))
          ).slice(0, 10) as string[];
          for (const name of names) {
            map[name] = await fetchYouTubeVideoId(`${name} recipe cooking`);
          }
        } else {
          const sessions = (aiResult.data as any).sessions ?? [];
          const names = Array.from(
            new Set(
              sessions
                .flatMap(
                  (s: AiSessionItem) =>
                    s.exercises?.map((e: AiExerciseItem) => e.exerciseName) ?? []
                )
                .filter((n: string | undefined): n is string => Boolean(n))
            )
          ).slice(0, 12) as string[];
          for (const name of names) {
            map[name] = await fetchYouTubeVideoId(`${name} exercise form tutorial`);
          }
        }
        return map;
      });

      // ── Step 4: Save to database ────────────────────────
      const savedResult = await step.run('save-to-database', async () => {
        if (planType === 'meal') {
          const generated = aiResult.data as any;
          const normalizedDays = normalizeMealPlanResponse(generated);
          if (normalizedDays.length === 0) throw new Error('AI returned empty meal plan');

          const existingCount = await prisma.mealPlan.count({ where: { userId } });
          const savedPlans = [];

          for (let w = 0; w < durationWeeks; w++) {
            const weekDays = normalizedDays.slice(w * 7, (w + 1) * 7);
            if (weekDays.length === 0) continue;

            const plan = await prisma.mealPlan.create({
              data: {
                userId,
                weekNumber: existingCount + w + 1,
                startDate: new Date(Date.now() + w * 7 * 86_400_000),
                endDate: new Date(Date.now() + (w + 1) * 7 * 86_400_000),
                totalKcal: generated.totalKcal,
                proteinG: generated.proteinG,
                carbsG: generated.carbsG,
                fatG: generated.fatG,
                shoppingList: generated.shoppingList ?? [],
                notes: generated.notes ?? '',
                status: 'APPROVED',
                meals: {
                  create: weekDays.flatMap((day) =>
                    (day.meals ?? []).map((meal) => ({
                      userId,
                      dayNumber: ((day.dayNumber - 1) % 7) + 1,
                      mealNumber: meal.mealNumber ?? 1,
                      mealName: meal.mealName ?? 'Meal',
                      scheduledAt: meal.scheduledAt ?? '08:00',
                      totalKcal: meal.totalKcal ?? 400,
                      proteinG: meal.proteinG ?? 30,
                      carbsG: meal.carbsG ?? 50,
                      fatG: meal.fatG ?? 15,
                      foods: {
                        create: (meal.foods ?? []).map((f) => ({
                          foodId: f.foodId ?? 'custom',
                          foodName: f.foodName ?? 'Food',
                          amountG: f.amountG ?? 100,
                          calories: f.calories ?? 200,
                          proteinG: f.proteinG ?? 15,
                          carbsG: f.carbsG ?? 20,
                          fatG: f.fatG ?? 5
                        }))
                      }
                    }))
                  )
                }
              },
              include: { meals: { include: { foods: true } } }
            });
            savedPlans.push(plan);
          }
          return { type: 'meal', savedPlans };
        } else {
          const generated = aiResult.data as any;
          if (!generated?.sessions || !Array.isArray(generated.sessions)) {
            throw new Error('AI returned invalid training program structure');
          }
          const startDate = new Date();
          const program = await prisma.trainingProgram.create({
            data: {
              userId,
              name: generated.programName ?? `${durationWeeks}-Week Custom Program`,
              goal:
                (await prisma.userProfile.findUnique({ where: { userId }, select: { goal: true } }))
                  ?.goal ?? 'HEALTHY',
              totalWeeks: durationWeeks,
              daysPerWeek: generated.sessions.filter((s: AiSessionItem) => s.weekNumber === 1)
                .length,
              startDate,
              endDate: new Date(startDate.getTime() + durationWeeks * 7 * 86_400_000),
              status: 'active',
              generalNotes: generated.generalNotes ?? '',
              sessions: {
                create: generated.sessions.map((sess: AiSessionItem) => {
                  const offsetDays = (sess.weekNumber! - 1) * 7 + (sess.dayOfWeek! - 1);
                  const sessionDate = new Date(startDate);
                  sessionDate.setDate(startDate.getDate() + offsetDays);
                  return {
                    userId,
                    weekNumber: sess.weekNumber ?? 1,
                    dayOfWeek: sess.dayOfWeek ?? 1,
                    scheduledDate: sessionDate,
                    sessionType: sess.sessionType ?? 'FULL_BODY',
                    durationMin: sess.durationMin ?? 50,
                    intensityLevel: sess.intensityLevel ?? 'MODERATE',
                    estimatedKcalBurn: sess.estimatedKcalBurn ?? 350,
                    warmupNotes: sess.warmupNotes ?? '5 min light cardio',
                    cooldownNotes: sess.cooldownNotes ?? '5 min static stretching',
                    status: 'SCHEDULED',
                    exercises: {
                      create: (sess.exercises ?? []).map((ex: AiExerciseItem, idx: number) => ({
                        exerciseName: ex.exerciseName ?? 'Exercise',
                        primaryMuscles: ex.primaryMuscles ?? [],
                        secondaryMuscles: ex.secondaryMuscles ?? [],
                        sets: ex.sets ?? 3,
                        repsTarget: ex.repsTarget ?? '10-12',
                        restSeconds: ex.restSeconds ?? 90,
                        tempo: ex.tempo ?? '2-0-2-0',
                        notes: ex.notes ?? '',
                        orderIndex: idx
                      }))
                    }
                  };
                })
              }
            },
            include: { sessions: { include: { exercises: true } } }
          });
          return { type: 'training', savedProgram: program };
        }
      });

      // ── Step 5: Notifications + cache invalidation ──────
      await step.run('notify-and-cleanup', async () => {
        // Invalidate user cache so next page load gets fresh data
        await invalidateUser(userId);

        // Send email notification
        const userBasic = await prisma.user.findUnique({
          where: { id: userId },
          select: { email: true, name: true }
        });
        if (userBasic?.email) {
          await sendPlanReadyEmail({
            to: userBasic.email,
            name: userBasic.name ?? 'Athlete',
            planType,
            planId:
              planType === 'meal'
                ? ((savedResult as { savedPlans?: Array<{ id: string }> }).savedPlans?.[0]?.id ??
                  '')
                : ((savedResult as { savedProgram?: { id: string } }).savedProgram?.id ?? '')
          });
        }
      });

      // Mark job as done
      await setJobStatus(jobId, {
        status: 'done',
        result: { planType, youtubeMap, ...savedResult },
        createdAt: event.data.jobId,
        updatedAt: new Date().toISOString()
      });

      timer({ jobId, planType });
      return { success: true, jobId };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error('Inngest: Plan generation failed', err, { userId, planType, jobId });

      await setJobStatus(jobId, {
        status: 'failed',
        error: errorMessage,
        createdAt: event.data.jobId,
        updatedAt: new Date().toISOString()
      });

      throw err; // Re-throw so Inngest can retry
    }
  }
);
