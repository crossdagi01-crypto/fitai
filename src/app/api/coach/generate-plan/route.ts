import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateJSONWithFallback } from '@/lib/ai/ai-service';
import { NextRequest, NextResponse } from 'next/server';

// ─────────────────────────────────────────────────────────
// YouTube Search — Multi-Strategy (autocomplete + scrape + invidious)
// ─────────────────────────────────────────────────────────

/**
 * Strategy 1: YouTube autocomplete (returns top search suggestions as proxy for popular videos)
 */
async function fetchYouTubeAutocomplete(query: string): Promise<string | null> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&q=${encodeURIComponent(query)}&hl=en`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000)
    });
    if (!res.ok) return null;
    // Parse JSONP-like response: window.google.ac.h(["query", [["suggestion"],...]])
    const text = await res.text();
    const match = text.match(/\["([^"]+)"/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Strategy 2: YouTube search page scrape for video IDs
 */
async function fetchYouTubeSearchPage(query: string): Promise<string | null> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIQAQ%3D%3D`; // filter: videos only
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

    // Multiple patterns to extract video ID
    const patterns = [
      /"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/,
      /\/watch\?v=([a-zA-Z0-9_-]{11})/,
      /"url":"\/watch\?v=([a-zA-Z0-9_-]{11})/
    ];

    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match?.[1]) return match[1];
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Strategy 3: Invidious API (open YouTube frontend, more scraping-friendly)
 */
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
      if (Array.isArray(data) && data[0]?.videoId) {
        return data[0].videoId;
      }
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Master YouTube video fetcher — tries all strategies in parallel, returns first success
 */
async function getYoutubeVideoId(name: string, type: 'meal' | 'exercise'): Promise<string | null> {
  // Build Amharic-aware queries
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

  // Run all strategies across all queries concurrently
  const attempts: Promise<string | null>[] = [];
  for (const query of queries) {
    attempts.push(fetchYouTubeSearchPage(query));
    attempts.push(fetchViaInvidious(query));
  }

  // Return first non-null result
  for (const attempt of attempts) {
    try {
      const result = await attempt;
      if (result) return result;
    } catch {
      continue;
    }
  }

  // Last resort: try one more time with simpler query
  return fetchYouTubeSearchPage(type === 'meal' ? `${name} cook` : `${name} exercise`);
}

// ─────────────────────────────────────────────────────────
// Batch YouTube fetch with concurrency limit
// ─────────────────────────────────────────────────────────

async function batchFetchYoutube(
  names: string[],
  type: 'meal' | 'exercise',
  limit = 12
): Promise<Record<string, string | null>> {
  const unique = Array.from(new Set(names)).slice(0, limit);
  const map: Record<string, string | null> = {};

  // Run in parallel batches of 4
  const batchSize = 4;
  for (let i = 0; i < unique.length; i += batchSize) {
    const batch = unique.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (name) => {
        const vid = await getYoutubeVideoId(name, type);
        return { name, vid };
      })
    );
    for (const r of results) {
      if (r.status === 'fulfilled') {
        map[r.value.name] = r.value.vid;
      }
    }
  }

  return map;
}

// ─────────────────────────────────────────────────────────
// Normalize AI meal plan response (handles both formats)
// ─────────────────────────────────────────────────────────

interface NormalizedDay {
  dayNumber: number;
  totalKcal: number;
  meals: Array<{
    mealNumber: number;
    mealName: string;
    scheduledAt: string;
    totalKcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    foods: Array<{
      foodId: string;
      foodName: string;
      amountG: number;
      calories: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
    }>;
  }>;
}

function normalizeMealPlanResponse(generated: any): NormalizedDay[] {
  // Format 1: { days: [{ dayNumber, meals: [] }] }
  if (Array.isArray(generated?.days)) {
    return generated.days;
  }

  // Format 2 (offline fallback): { meals: [{ dayNumber, mealNumber, ... }] }
  if (Array.isArray(generated?.meals)) {
    const dayMap = new Map<number, NormalizedDay>();
    for (const meal of generated.meals) {
      const dn = meal.dayNumber ?? 1;
      if (!dayMap.has(dn)) {
        dayMap.set(dn, { dayNumber: dn, totalKcal: 0, meals: [] });
      }
      dayMap.get(dn)!.meals.push(meal);
      dayMap.get(dn)!.totalKcal += meal.totalKcal ?? 0;
    }
    return Array.from(dayMap.values()).sort((a, b) => a.dayNumber - b.dayNumber);
  }

  // Format 3: flat sessions as an array directly
  if (Array.isArray(generated)) {
    return generated;
  }

  return [];
}

// ─────────────────────────────────────────────────────────
// POST /api/coach/generate-plan
// ─────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { planType, durationWeeks: rawDuration } = body;

    // Ensure durationWeeks is a number (1, 2, 3, or 4)
    const durationWeeks = Math.min(4, Math.max(1, parseInt(String(rawDuration ?? '1'), 10) || 1));

    if (!planType || !['meal', 'training'].includes(planType)) {
      return NextResponse.json(
        { error: 'Invalid plan type. Must be "meal" or "training".' },
        { status: 400 }
      );
    }

    // Fetch user with profile
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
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

    const profile = user.profile;
    const dietary = user.dietary;

    // Fetch active custom prompt from DB
    const customPrompt = await prisma.systemPromptTemplate.findFirst({
      where: {
        category: planType === 'meal' ? 'MEAL_PLANNING' : 'TRAINING_DESIGN',
        isActive: true
      },
      orderBy: { priority: 'desc' }
    });

    // ── MEAL PLAN ──────────────────────────────────────────
    if (planType === 'meal') {
      console.log(`[GENERATE_PLAN] 🥗 Meal Plan — ${durationWeeks} week(s) for ${user.name}`);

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

      const existingPlanCount = await prisma.mealPlan.count({ where: { userId: session.user.id } });

      const targetKcal = profile.tdee ?? 2000;
      const targetProtein = Math.round((profile.weightKg ?? 70) * 1.8);
      const targetCarbs = Math.round((targetKcal * 0.45) / 4);
      const targetFat = Math.round((targetKcal * 0.28) / 9);
      const mealCount = dietary?.mealCount ?? 3;
      const totalDays = durationWeeks * 7;

      const prompt = `
You are an expert nutritionist. Generate a personalized ${durationWeeks}-week Meal Plan for client "${user.name || 'Client'}".
Total days: ${totalDays} (Day 1 through Day ${totalDays}).

CLIENT PROFILE:
- Age: ${profile.age ?? 25}, Sex: ${profile.sex ?? 'MALE'}
- Weight: ${profile.weightKg ?? 70}kg, Height: ${profile.heightCm ?? 170}cm
- Goal: ${profile.goal ?? 'HEALTHY'}
- Daily Target: ${targetKcal} kcal | Protein: ${targetProtein}g | Carbs: ${targetCarbs}g | Fat: ${targetFat}g
- Meals per day: ${mealCount}
- Dietary restrictions: ${dietary?.restrictions?.join(', ') || 'None'}
- Allergies: ${dietary?.allergies?.join(', ') || 'None'}
- Preferred cuisines: ${dietary?.cuisines?.join(', ') || 'Any (include Ethiopian: Shiro, Tibs, Injera, Doro Wat)'}

AVAILABLE DB RECIPES (prioritize matching these):
${JSON.stringify(dbRecipes.slice(0, 20))}

RULES:
1. Include Ethiopian dishes (Injera, Shiro, Tibs, Doro Wat, Kitfo) wherever appropriate.
2. Use Carb Cycling: High Carb Days (Mon/Wed/Fri), Low Carb Days (Tue/Thu/Sat), Moderate (Sun).
3. Generate exactly ${totalDays} days. Day numbers go from 1 to ${totalDays}.
4. Return ONLY valid JSON, no markdown, no extra text.

REQUIRED JSON SCHEMA:
{
  "totalKcal": <average daily kcal>,
  "proteinG": <average daily protein grams>,
  "carbsG": <average daily carbs grams>,
  "fatG": <average daily fat grams>,
  "shoppingList": ["<ingredient with amount>"],
  "notes": "<brief nutritionist summary>",
  "days": [
    {
      "dayNumber": <1 to ${totalDays}>,
      "totalKcal": <total kcal this day>,
      "meals": [
        {
          "mealNumber": <1 to ${mealCount}>,
          "mealName": "<Breakfast|Morning Snack|Lunch|Afternoon Snack|Dinner>",
          "scheduledAt": "<HH:MM>",
          "totalKcal": <number>,
          "proteinG": <number>,
          "carbsG": <number>,
          "fatG": <number>,
          "foods": [
            {
              "foodId": "<matching-db-recipe-id or custom-slug>",
              "foodName": "<specific food name>",
              "amountG": <number>,
              "calories": <number>,
              "proteinG": <number>,
              "carbsG": <number>,
              "fatG": <number>
            }
          ]
        }
      ]
    }
  ]
}
`;

      const aiResponse = await generateJSONWithFallback<any>(
        { userId: session.user.id, taskType: 'MEAL_PLAN', prompt },
        { systemPromptOverride: customPrompt?.basePrompt || undefined, maxTokens: 12000 }
      );

      const generated = aiResponse.data;
      const normalizedDays = normalizeMealPlanResponse(generated);

      if (normalizedDays.length === 0) {
        throw new Error('AI returned empty meal plan. Please try again.');
      }

      // Extract unique meal names for YouTube lookup
      const uniqueMealNames = Array.from(
        new Set(
          normalizedDays.flatMap((d) =>
            d.meals.map((m) => m.mealName || m.foods?.[0]?.foodName).filter(Boolean)
          )
        )
      ) as string[];

      // Batch fetch YouTube videos concurrently
      const youtubeMap = await batchFetchYoutube(uniqueMealNames, 'meal', 12);

      // Save each week to DB
      const savedPlans = [];
      for (let w = 0; w < durationWeeks; w++) {
        const weekDays = normalizedDays.slice(w * 7, (w + 1) * 7);
        if (weekDays.length === 0) continue;

        const weekNum = existingPlanCount + w + 1;
        const savedWeek = await prisma.mealPlan.create({
          data: {
            userId: session.user.id,
            weekNumber: weekNum,
            startDate: new Date(Date.now() + w * 7 * 24 * 60 * 60 * 1000),
            endDate: new Date(Date.now() + (w + 1) * 7 * 24 * 60 * 60 * 1000),
            totalKcal: generated.totalKcal ?? targetKcal,
            proteinG: generated.proteinG ?? targetProtein,
            carbsG: generated.carbsG ?? targetCarbs,
            fatG: generated.fatG ?? targetFat,
            shoppingList: generated.shoppingList ?? [],
            notes: generated.notes ?? '',
            status: 'APPROVED',
            meals: {
              create: weekDays.flatMap((day) =>
                (day.meals ?? []).map((meal: any) => ({
                  userId: session.user.id,
                  dayNumber: ((day.dayNumber - 1) % 7) + 1,
                  mealNumber: meal.mealNumber ?? 1,
                  mealName: meal.mealName ?? 'Meal',
                  scheduledAt: meal.scheduledAt ?? '08:00',
                  totalKcal: meal.totalKcal ?? 400,
                  proteinG: meal.proteinG ?? 30,
                  carbsG: meal.carbsG ?? 50,
                  fatG: meal.fatG ?? 15,
                  foods: {
                    create: (meal.foods ?? []).map((f: any) => ({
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

    // ── TRAINING PLAN ─────────────────────────────────────
    console.log(`[GENERATE_PLAN] 🏋️ Training Plan — ${durationWeeks} week(s) for ${user.name}`);

    // Archive existing active programs
    await prisma.trainingProgram.updateMany({
      where: { userId: session.user.id, status: 'active' },
      data: { status: 'archived' }
    });

    const dbExercises = await prisma.exercise.findMany({
      where: { isActive: true },
      take: 30,
      select: { id: true, name: true, type: true, primaryMuscles: true, difficulty: true }
    });

    const totalDays = durationWeeks * 7;

    const prompt = `
You are an elite strength coach. Generate a personalized progressive overload training program for "${user.name || 'Client'}".
Duration: ${durationWeeks} week(s) (${totalDays} days total).

CLIENT PROFILE:
- Experience level: ${profile.experience ?? 'INTERMEDIATE'}
- Goal: ${profile.goal ?? 'HEALTHY'}
- Workout location: ${profile.workoutLocation ?? 'GYM'}
- Available equipment: ${profile.equipment?.join(', ') || 'Standard gym equipment'}
- Injuries/limitations: ${profile.injuries ?? 'None'}

AVAILABLE EXERCISES IN DATABASE (use these names when possible):
${JSON.stringify(dbExercises.slice(0, 25))}

RULES:
1. PROGRESSIVE OVERLOAD: Increase sets, reps, or intensity each week.
2. Include rest/recovery days (at least 2 per week).
3. Only include sessions for training days (not all 7 days need sessions).
4. Return ONLY valid JSON, no markdown, no extra text.

REQUIRED JSON SCHEMA:
{
  "programName": "<creative program name>",
  "generalNotes": "<brief coaching philosophy>",
  "sessions": [
    {
      "weekNumber": <1 to ${durationWeeks}>,
      "dayOfWeek": <1-7, where 1=Monday, 7=Sunday>,
      "sessionType": "<PUSH|PULL|LEGS|FULL_BODY|HIIT|CARDIO|UPPER|LOWER>",
      "durationMin": <45-75>,
      "intensityLevel": "<HIGH|MODERATE|LOW>",
      "estimatedKcalBurn": <number>,
      "warmupNotes": "<5-10 min warmup description>",
      "cooldownNotes": "<5 min cooldown description>",
      "exercises": [
        {
          "exerciseName": "<exercise name>",
          "primaryMuscles": ["<muscle>"],
          "secondaryMuscles": ["<muscle>"],
          "sets": <number>,
          "repsTarget": "<e.g. 8-12 or 30sec>",
          "restSeconds": <number>,
          "tempo": "<e.g. 3-0-1-0>",
          "notes": "<form cue>"
        }
      ]
    }
  ]
}
`;

    const aiResponse = await generateJSONWithFallback<any>(
      { userId: session.user.id, taskType: 'TRAINING_PROGRAM', prompt },
      { systemPromptOverride: customPrompt?.basePrompt || undefined, maxTokens: 12000 }
    );

    const generated = aiResponse.data;

    if (!generated?.sessions || !Array.isArray(generated.sessions)) {
      throw new Error('AI returned invalid training program structure. Please try again.');
    }

    // Extract unique exercise names for YouTube
    const uniqueExNames = Array.from(
      new Set(
        generated.sessions.flatMap(
          (s: any) => s.exercises?.map((e: any) => e.exerciseName).filter(Boolean) ?? []
        )
      )
    ) as string[];

    const youtubeMap = await batchFetchYoutube(uniqueExNames, 'exercise', 15);

    // Save training program
    const startDate = new Date();
    const endDate = new Date(startDate.getTime() + durationWeeks * 7 * 24 * 60 * 60 * 1000);

    const savedProgram = await prisma.trainingProgram.create({
      data: {
        userId: session.user.id,
        name: generated.programName ?? `${durationWeeks}-Week Custom Program`,
        goal: profile.goal ?? 'HEALTHY',
        totalWeeks: durationWeeks,
        daysPerWeek: generated.sessions.filter((s: any) => s.weekNumber === 1).length,
        startDate,
        endDate,
        status: 'active',
        generalNotes: generated.generalNotes ?? '',
        sessions: {
          create: generated.sessions.map((sess: any) => {
            const offsetDays = (sess.weekNumber - 1) * 7 + (sess.dayOfWeek - 1);
            const sessionDate = new Date(startDate);
            sessionDate.setDate(startDate.getDate() + offsetDays);

            return {
              userId: session.user.id,
              weekNumber: sess.weekNumber ?? 1,
              dayOfWeek: sess.dayOfWeek ?? 1,
              scheduledDate: sessionDate,
              sessionType: sess.sessionType ?? 'FULL_BODY',
              durationMin: sess.durationMin ?? 50,
              intensityLevel: sess.intensityLevel ?? 'MODERATE',
              estimatedKcalBurn: sess.estimatedKcalBurn ?? 350,
              warmupNotes: sess.warmupNotes ?? '5-10 min light cardio and dynamic stretching.',
              cooldownNotes: sess.cooldownNotes ?? '5 min static stretching.',
              status: 'SCHEDULED',
              exercises: {
                create: (sess.exercises ?? []).map((ex: any, idx: number) => ({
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

    return NextResponse.json({
      success: true,
      planType: 'training',
      durationWeeks,
      programName: generated.programName,
      generalNotes: generated.generalNotes,
      youtubeMap,
      savedProgram
    });
  } catch (err: any) {
    console.error('[COACH_GENERATE_PLAN_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to generate fitness plan. Please try again.' },
      { status: 500 }
    );
  }
}
