/**
 * FitLife AI — Plan Generation Route
 *
 * ARCHITECTURE CHANGE: This route is now non-blocking.
 * Instead of waiting 30-60s for AI to generate, it:
 *   1. Validates the request
 *   2. Checks rate limit (5 AI generations/hr per user)
 *   3. Enqueues a background job via Inngest
 *   4. Returns immediately with { jobId }
 *
 * Client polls GET /api/coach/job-status/[jobId] to get the result.
 *
 * Legacy synchronous mode is available for backward compatibility by
 * passing { sync: true } in the request body (used by admin tools only).
 */

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateJSONWithFallback } from '@/lib/ai/ai-service';
import { NextRequest, NextResponse } from 'next/server';
import { inngest } from '@/lib/inngest/client';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { setJobStatus } from '@/lib/cache';
import { logger } from '@/lib/logger';
import { randomUUID } from 'crypto';

// ─────────────────────────────────────────────────────────
// YouTube Search Helpers (kept for sync/fallback mode)
// ─────────────────────────────────────────────────────────

async function fetchYouTubeSearchPage(query: string): Promise<string | null> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%3D%3D`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const html = await res.text();
    const patterns = [/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/, /\/watch\?v=([a-zA-Z0-9_-]{11})/];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return match[1];
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchViaInvidious(query: string): Promise<string | null> {
  const instances = [
    'https://invidious.tiekoetter.com',
    'https://invidious.nerdvpn.de',
    'https://yt.artemislena.eu'
  ];
  for (const instance of instances) {
    try {
      const url = `${instance}/api/v1/search?q=${encodeURIComponent(query)}&type=video&fields=videoId&page=1`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(7000)
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data[0]?.videoId) return data[0].videoId;
    } catch {
      continue;
    }
  }
  return null;
}

async function getYoutubeVideoId(name: string, type: 'meal' | 'exercise'): Promise<string | null> {
  const lower = name.toLowerCase();
  const amharicMap: Record<string, string> = {
    'doro wat': 'ዶሮ ወጥ',
    'doro wot': 'ዶሮ ወጥ',
    'misir wat': 'ምስር ወጥ',
    'misir wot': 'ምስር ወጥ',
    'shiro wat': 'ሽሮ ወጥ',
    'shiro wot': 'ሽሮ ወጥ',
    shiro: 'ሽሮ',
    tibs: 'ጥብስ',
    'beef tibs': 'የበሬ ጥብስ',
    'shekla tibs': 'ሸክላ ጥብስ',
    kitfo: 'ክትፎ',
    injera: 'እንጀራ',
    gomen: 'ጎመን',
    'key wat': 'ቀይ ወጥ',
    firfir: 'ፍርፍር',
    genfo: 'ገንፎ',
    chechebsa: 'ጨጨብሳ'
  };

  let baseQuery = name;
  let isEthiopian = false;
  for (const [eng, amh] of Object.entries(amharicMap)) {
    if (lower.includes(eng)) {
      baseQuery = amh;
      isEthiopian = true;
      break;
    }
  }

  const queries = isEthiopian
    ? [`${baseQuery} አሰራር`, `${name} recipe cooking`]
    : type === 'meal'
      ? [`${name} recipe cooking tutorial`, `how to cook ${name}`]
      : [`${name} exercise form tutorial`, `${name} how to workout`];

  const attempts = queries.flatMap((q) => [fetchYouTubeSearchPage(q), fetchViaInvidious(q)]);
  for (const attempt of attempts) {
    try {
      const result = await attempt;
      if (result) return result;
    } catch {
      continue;
    }
  }
  return fetchYouTubeSearchPage(type === 'meal' ? `${name} cook` : `${name} exercise`);
}

async function batchFetchYoutube(
  names: string[],
  type: 'meal' | 'exercise',
  limit = 12
): Promise<Record<string, string | null>> {
  const unique = Array.from(new Set(names)).slice(0, limit);
  const map: Record<string, string | null> = {};
  const batchSize = 4;
  for (let i = 0; i < unique.length; i += batchSize) {
    const batch = unique.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (name) => ({ name, vid: await getYoutubeVideoId(name, type) }))
    );
    for (const r of results) {
      if (r.status === 'fulfilled') map[r.value.name] = r.value.vid;
    }
  }
  return map;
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
// POST /api/coach/generate-plan
// ─────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const timer = logger.startTimer('generate-plan-route');

  try {
    // ── Auth ─────────────────────────────────────────────
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // ── Rate Limit ───────────────────────────────────────
    const rateLimitResponse = await rejectIfAiRateLimited(userId);
    if (rateLimitResponse) return rateLimitResponse;

    // ── Parse + Validate Body ────────────────────────────
    const body = await req.json();
    const { planType, durationWeeks: rawDuration, sync = false } = body;

    const durationWeeks = Math.min(4, Math.max(1, parseInt(String(rawDuration ?? '1'), 10) || 1));

    if (!planType || !['meal', 'training'].includes(planType)) {
      return NextResponse.json(
        { error: 'Invalid plan type. Must be "meal" or "training".' },
        { status: 400 }
      );
    }

    // ── Check Profile Completeness ───────────────────────
    const user = await prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { profile: true, dietary: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    if (!user.profile) {
      return NextResponse.json(
        { error: 'Please complete your profile first before generating a plan.' },
        { status: 400 }
      );
    }

    // ── Async Mode (default, recommended) ────────────────
    if (!sync) {
      const jobId = randomUUID();

      // Mark as queued in Redis immediately
      await setJobStatus(jobId, {
        status: 'queued',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      // Send event to Inngest — non-blocking
      await inngest.send({
        name: 'fitlife/plan.generate',
        data: { userId, planType, durationWeeks, jobId }
      });

      logger.info('Plan generation job queued', { userId, planType, durationWeeks, jobId });
      timer({ jobId, mode: 'async' });

      return NextResponse.json(
        {
          success: true,
          mode: 'async',
          jobId,
          message:
            'Your plan is being generated. Poll /api/coach/job-status/:jobId for the result.',
          estimatedWaitSeconds: planType === 'meal' ? 30 : 20
        },
        { status: 202 } // 202 Accepted = request received, processing async
      );
    }

    // ── Sync Mode (admin/debug only) ─────────────────────
    logger.warn('generate-plan: sync mode used (not recommended in production)', { userId });

    const profile = user.profile;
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
      logger.info('Sync meal plan generation started', { userId, durationWeeks });

      const dbRecipes = await prisma.recipe.findMany({
        where: { isActive: true },
        take: 30,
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

      const existingPlanCount = await prisma.mealPlan.count({ where: { userId } });
      const targetKcal = profile.tdee ?? 2000;
      const targetProtein = Math.round((profile.weightKg ?? 70) * 1.8);
      const targetCarbs = Math.round((targetKcal * 0.45) / 4);
      const targetFat = Math.round((targetKcal * 0.28) / 9);
      const mealCount = dietary?.mealCount ?? 3;
      const totalDays = durationWeeks * 7;

      const prompt = `You are an elite clinical nutritionist and expert chef. Generate a highly personalized ${durationWeeks}-week Meal Plan for client "${user.name || 'Client'}" designed to achieve their goal of "${profile.goal ?? 'HEALTHY'}".
Total days: ${totalDays} (Day 1 through Day ${totalDays}).
CLIENT BIOMETRICS: Age: ${profile.age ?? 25}, Sex: ${profile.sex ?? 'MALE'}, Weight: ${profile.weightKg ?? 70}kg, Height: ${profile.heightCm ?? 170}cm.
Daily targets: ${targetKcal} kcal | Protein: ${targetProtein}g | Carbs: ${targetCarbs}g | Fat: ${targetFat}g. Meals per day: ${mealCount}.
Dietary restrictions: ${dietary?.restrictions?.join(', ') || 'None'}. Allergies: ${dietary?.allergies?.join(', ') || 'None'}.
Preferred cuisines: ${dietary?.cuisines?.join(', ') || 'Include traditional Ethiopian gourmet: Shiro Wat, Beef Tibs, Teff Injera, Doro Wat, Kitfo, Chechebsa'}.
Available DB recipes: ${JSON.stringify(dbRecipes.slice(0, 20))}.${cafeInfo}
RULES: Daily variety (no repeated meals on consecutive days), carb cycling (High Carb Mon/Wed/Fri, Low Carb Tue/Thu/Sat, Moderate Sun), detailed macros for every food item.
Return ONLY valid JSON (no markdown, no backticks):
{"totalKcal":${targetKcal},"proteinG":${targetProtein},"carbsG":${targetCarbs},"fatG":${targetFat},"shoppingList":["<ingredient with amount>"],"notes":"<nutritionist summary>","days":[{"dayNumber":1,"totalKcal":2000,"meals":[{"mealNumber":1,"mealName":"Breakfast","scheduledAt":"08:00","totalKcal":500,"proteinG":35,"carbsG":60,"fatG":12,"foods":[{"foodId":"slug","foodName":"Specific Name","amountG":150,"calories":300,"proteinG":20,"carbsG":40,"fatG":8}]}]}]}`;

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

      const aiResponse = await generateJSONWithFallback<AiMealPlanResponse>(
        { userId, taskType: 'MEAL_PLAN', prompt },
        { systemPromptOverride, maxTokens: 12000 }
      );

      const generated = aiResponse.data;
      const normalizedDays = normalizeMealPlanResponse(generated);

      if (normalizedDays.length === 0) {
        throw new Error('AI returned empty meal plan. Please try again.');
      }

      const uniqueMealNames = Array.from(
        new Set(
          normalizedDays.flatMap((d) =>
            d.meals.map((m) => m.mealName || m.foods?.[0]?.foodName).filter(Boolean)
          )
        )
      ) as string[];
      const youtubeMap = await batchFetchYoutube(uniqueMealNames, 'meal', 12);

      const savedPlans = [];
      for (let w = 0; w < durationWeeks; w++) {
        const weekDays = normalizedDays.slice(w * 7, (w + 1) * 7);
        if (weekDays.length === 0) continue;

        const savedWeek = await prisma.mealPlan.create({
          data: {
            userId,
            weekNumber: existingPlanCount + w + 1,
            startDate: new Date(Date.now() + w * 7 * 86_400_000),
            endDate: new Date(Date.now() + (w + 1) * 7 * 86_400_000),
            totalKcal: generated.totalKcal ?? targetKcal,
            proteinG: generated.proteinG ?? targetProtein,
            carbsG: generated.carbsG ?? targetCarbs,
            fatG: generated.fatG ?? targetFat,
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
                      foodId: f.foodId ?? 'custom-food',
                      foodName: f.foodName ?? 'Food item',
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
        savedPlans.push(savedWeek);
      }

      timer({ planType: 'meal', mode: 'sync' });
      return NextResponse.json({
        success: true,
        planType: 'meal',
        durationWeeks,
        notes: generated.notes,
        shoppingList: generated.shoppingList,
        youtubeMap,
        savedPlans
      });
    }

    // ── Sync Training Plan ───────────────────────────────
    logger.info('Sync training plan generation started', { userId, durationWeeks });

    const dbExercises = await prisma.exercise.findMany({
      where: { isActive: true },
      take: 30,
      select: { id: true, name: true, type: true, primaryMuscles: true, difficulty: true }
    });

    const totalDays = durationWeeks * 7;
    const prompt = `You are an elite strength coach. Generate a personalized progressive overload training program for "${user.name || 'Client'}".
Duration: ${durationWeeks} week(s) (${totalDays} days total).
CLIENT: Experience: ${profile.experience ?? 'INTERMEDIATE'}, Goal: ${profile.goal ?? 'HEALTHY'}, Location: ${profile.workoutLocation ?? 'GYM'}, Equipment: ${profile.equipment?.join(', ') || 'Standard gym'}, Injuries: ${profile.injuries ?? 'None'}.${gymInfo}
DB exercises: ${JSON.stringify(dbExercises.slice(0, 25))}.
RULES: Progressive overload each week, at least 2 rest days/week, return ONLY valid JSON:
{"programName":"<name>","generalNotes":"<philosophy>","sessions":[{"weekNumber":1,"dayOfWeek":1,"sessionType":"PUSH","durationMin":60,"intensityLevel":"MODERATE","estimatedKcalBurn":350,"warmupNotes":"5-10 min","cooldownNotes":"5 min","exercises":[{"exerciseName":"<name>","primaryMuscles":["<muscle>"],"secondaryMuscles":["<muscle>"],"sets":4,"repsTarget":"8-12","restSeconds":90,"tempo":"3-0-1-0","notes":"<form cue>"}]}]}`;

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

    const aiResponse = await generateJSONWithFallback<AiTrainingResponse>(
      { userId, taskType: 'TRAINING_PROGRAM', prompt },
      { systemPromptOverride, maxTokens: 12000 }
    );

    const generated = aiResponse.data;
    if (!generated?.sessions || !Array.isArray(generated.sessions)) {
      throw new Error('AI returned invalid training program structure.');
    }

    const uniqueExNames = Array.from(
      new Set(
        generated.sessions.flatMap(
          (s) =>
            s.exercises?.map((e) => e.exerciseName).filter((n): n is string => Boolean(n)) ?? []
        )
      )
    );
    const youtubeMap = await batchFetchYoutube(uniqueExNames, 'exercise', 15);

    const startDate = new Date();
    const savedProgram = await prisma.trainingProgram.create({
      data: {
        userId,
        name: generated.programName ?? `${durationWeeks}-Week Custom Program`,
        goal: profile.goal ?? 'HEALTHY',
        totalWeeks: durationWeeks,
        daysPerWeek: generated.sessions.filter((s) => s.weekNumber === 1).length,
        startDate,
        endDate: new Date(startDate.getTime() + durationWeeks * 7 * 86_400_000),
        status: 'active',
        generalNotes: generated.generalNotes ?? '',
        sessions: {
          create: generated.sessions.map((sess) => {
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
              warmupNotes: sess.warmupNotes ?? '5-10 min light cardio',
              cooldownNotes: sess.cooldownNotes ?? '5 min static stretching',
              status: 'SCHEDULED',
              exercises: {
                create: (sess.exercises ?? []).map((ex, idx) => ({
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

    timer({ planType: 'training', mode: 'sync' });
    return NextResponse.json({
      success: true,
      planType: 'training',
      durationWeeks,
      programName: generated.programName,
      generalNotes: generated.generalNotes,
      youtubeMap,
      savedProgram
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate fitness plan. Please try again.';
    logger.error('[COACH_GENERATE_PLAN_ERROR]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
