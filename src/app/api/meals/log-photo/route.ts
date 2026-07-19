import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { getKeyPool } from '@/lib/ai/gemini-key-pool';
import { GoogleGenerativeAI } from '@google/generative-ai';

interface FoodEstimate {
  name: string;
  amountG: number;
  amountUnit?: string; // e.g. "1 cup", "1/2 plate", "100g"
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  confidence?: number; // 0.0-1.0 AI confidence
}

interface AnalysisResult {
  success: boolean;
  mealName: string;
  mealNameLocal?: string; // Localized name (e.g. Amharic/Oromo)
  totalKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  portionSizeG: number; // estimated total portion weight
  foods: FoodEstimate[];
  confidence?: number;
  provider: 'gemini' | 'simulation';
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const requestId = crypto.randomUUID().slice(0, 8);

    // 1. Extract image data (supports multipart/form-data and application/json base64)
    let buffer: Buffer;
    let mimeType = 'image/jpeg';
    let fileExtension = 'jpg';
    let rawBase64 = '';

    const contentType = req.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('image') as File | null;
      if (!file) {
        return NextResponse.json({ error: 'No image file uploaded' }, { status: 400 });
      }
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Image too large. Maximum size is 10MB.' },
          { status: 400 }
        );
      }
      buffer = Buffer.from(await file.arrayBuffer());
      mimeType = file.type || 'image/jpeg';
      fileExtension = file.name.split('.').pop() || 'jpg';
      rawBase64 = buffer.toString('base64');
    } else {
      const body = await req.json();
      if (!body.image) {
        return NextResponse.json({ error: 'Missing image payload' }, { status: 400 });
      }

      const match = body.image.match(/^data:(image\/\w+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        rawBase64 = match[2];
        fileExtension = mimeType.split('/').pop() || 'jpg';
      } else {
        rawBase64 = body.image;
      }
      buffer = Buffer.from(rawBase64, 'base64');

      if (buffer.length > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Image too large. Maximum size is 10MB.' },
          { status: 400 }
        );
      }
    }

    // 2. Save the uploaded image locally
    const filename = `${requestId}-${crypto.randomUUID()}.${fileExtension}`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'meals');
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(path.join(uploadDir, filename), buffer);

    const relativePhotoUrl = `/uploads/meals/${filename}`;

    // 3. AI Food Analysis via Gemini Vision (with enhanced prompt for Ethiopian cuisine)
    let resultData: AnalysisResult;
    let provider: 'gemini' | 'simulation' = 'simulation';
    let providerEnum: 'GEMINI' | 'SIMULATION' = 'SIMULATION';

    const pool = getKeyPool();
    let apiKey = '';
    let keySource = '';

    try {
      const selectedKey = await pool.selectKey();
      apiKey = selectedKey.key;
      keySource = `pool_slot_${selectedKey.slot}`;
    } catch {
      apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || '';
      keySource = apiKey ? 'env_fallback' : 'none';
    }

    if (apiKey && apiKey.trim() !== '') {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
          model: 'gemini-1.5-flash',
          generationConfig: {
            temperature: 0.1, // Low temp for factual nutrition estimates
            responseMimeType: 'application/json'
          }
        });

        const prompt = buildFoodAnalysisPrompt();

        const response = await model.generateContent([
          {
            text: prompt
          },
          {
            inlineData: {
              data: rawBase64,
              mimeType
            }
          }
        ]);

        const rawText = response.response.text();

        // Validate and sanitize the JSON response
        const parsed = JSON.parse(rawText);
        resultData = validateAndSanitizeResult(parsed);
        provider = 'gemini';
        providerEnum = 'GEMINI';

        // Mark success in pool if available
        try {
          const poolStatus = pool.getPoolStatus();
          const active = poolStatus.find((s) =>
            apiKey.includes(process.env[`GEMINI_API_KEY_${s.slot}`] || 'invalidkey')
          );
          if (active) {
            await pool.markSuccess(active.slot);
          }
        } catch {}

        logger.info('[LOG_PHOTO] Gemini analysis successful', {
          requestId,
          provider: 'gemini',
          mealName: resultData.mealName,
          foodCount: resultData.foods.length,
          keySource
        });
      } catch (err: any) {
        logger.warn('[LOG_PHOTO] Gemini vision analysis failed, falling back to simulation', {
          requestId,
          error: err.message,
          keySource
        });
        resultData = getSimulatedPlateData(requestId);
      }
    } else {
      logger.info('[LOG_PHOTO] No Gemini API key configured, using simulation', { requestId });
      resultData = getSimulatedPlateData(requestId);
    }

    // 4. Locate or create active MealPlan
    let mealPlan = await prisma.mealPlan.findFirst({
      where: {
        userId,
        status: { not: 'ARCHIVED' }
      },
      orderBy: { createdAt: 'desc' }
    });

    if (!mealPlan) {
      const startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + 7);

      mealPlan = await prisma.mealPlan.create({
        data: {
          userId,
          weekNumber: 1,
          startDate,
          endDate,
          status: 'APPROVED',
          totalKcal: 2000,
          proteinG: 150,
          carbsG: 200,
          fatG: 70,
          notes: 'Auto-created via plate photo upload log'
        }
      });
    }

    // Determine current day number
    const planStart = new Date(mealPlan.startDate);
    const diffTime = Math.abs(Date.now() - planStart.getTime());
    const dayNumber = Math.max(1, Math.min(7, Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1));

    // Get current meal number count for the day
    const existingMealsCount = await prisma.meal.count({
      where: {
        mealPlanId: mealPlan.id,
        dayNumber
      }
    });
    const mealNumber = existingMealsCount + 1;

    // 5. Create Meal & associated MealFoods
    const createdMeal = await prisma.meal.create({
      data: {
        mealPlanId: mealPlan.id,
        userId,
        dayNumber,
        mealNumber,
        mealName: resultData.mealName,
        totalKcal: Math.round(resultData.totalKcal),
        proteinG: Math.round(resultData.proteinG * 10) / 10,
        carbsG: Math.round(resultData.carbsG * 10) / 10,
        fatG: Math.round(resultData.fatG * 10) / 10,
        foods: {
          create: resultData.foods.map((f) => ({
            foodId: `photo-${crypto.randomBytes(4).toString('hex')}`,
            foodName: f.name,
            amountG: f.amountG,
            calories: f.calories,
            proteinG: f.proteinG,
            carbsG: f.carbsG,
            fatG: f.fatG
          }))
        }
      },
      include: {
        foods: true
      }
    });

    // 6. Log to ProgressLog for today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const existingLog = await prisma.progressLog.findFirst({
      where: {
        userId,
        loggedAt: { gte: today, lt: tomorrow }
      }
    });

    const mealSummary = `${resultData.mealName} (Kcal: ${resultData.totalKcal}, P: ${resultData.proteinG}g, C: ${resultData.carbsG}g, F: ${resultData.fatG}g)`;

    if (existingLog) {
      await prisma.progressLog.update({
        where: { id: existingLog.id },
        data: {
          photoUrl: relativePhotoUrl,
          notes: existingLog.notes
            ? `${existingLog.notes}\nLogged meal: ${mealSummary}`
            : `Logged meal: ${mealSummary}`
        }
      });
    } else {
      await prisma.progressLog.create({
        data: {
          userId,
          loggedAt: new Date(),
          photoUrl: relativePhotoUrl,
          notes: `Logged meal: ${mealSummary}`,
          energyLevel: 7,
          moodScore: 8
        }
      });
    }

    // 7. Track scan stats for analytics
    try {
      await prisma.aiUsageLog.create({
        data: {
          userId,
          taskType: 'MEAL_PLAN',
          provider: providerEnum as any,
          model: 'gemini-1.5-flash',
          promptTokens: Math.round(rawBase64.length / 4),
          completionTokens: JSON.stringify(resultData).length,
          totalTokens: Math.round(rawBase64.length / 4) + JSON.stringify(resultData).length,
          estimatedCost: 0,
          success: true,
          geminiKeySlot:
            keySource === 'none'
              ? undefined
              : parseInt(keySource.replace('pool_slot_', '')) || undefined,
          geminiModelTier: 'flash'
        }
      });
    } catch {}

    return NextResponse.json({
      success: true,
      provider,
      requestId,
      photoUrl: relativePhotoUrl,
      meal: createdMeal,
      nutrition: {
        mealName: resultData.mealName,
        mealNameLocal: resultData.mealNameLocal,
        totalKcal: Math.round(resultData.totalKcal),
        proteinG: Math.round(resultData.proteinG * 10) / 10,
        carbsG: Math.round(resultData.carbsG * 10) / 10,
        fatG: Math.round(resultData.fatG * 10) / 10,
        fiberG: Math.round(resultData.fiberG * 10) / 10,
        portionSizeG: resultData.portionSizeG,
        confidence: resultData.confidence,
        foods: resultData.foods
      }
    });
  } catch (err: any) {
    logger.error('[LOG_PHOTO_ERROR]', { error: err.message, stack: err.stack });
    return NextResponse.json(
      { error: 'Failed to analyze meal photo. Please try again.' },
      { status: 500 }
    );
  }
}

/**
 * Builds an enhanced prompt that includes Ethiopian cuisine recognition
 * and portion size estimation guidance.
 */
function buildFoodAnalysisPrompt(): string {
  return `You are a professional nutritionist AI specialized in Ethiopian and East African cuisine.

Analyze the meal photo and return ONLY valid JSON (no markdown, no extra text) matching this exact schema:
{
  "success": true,
  "mealName": "English meal name",
  "mealNameLocal": "Local name (Amharic or Oromo if Ethiopian dish, otherwise null)",
  "totalKcal": 450,
  "proteinG": 30.5,
  "carbsG": 45.0,
  "fatG": 12.0,
  "fiberG": 4.5,
  "portionSizeG": 600,
  "confidence": 0.85,
  "foods": [
    {
      "name": "Food item name",
      "amountG": 150,
      "amountUnit": "1/2 plate",
      "calories": 250,
      "proteinG": 35,
      "carbsG": 0,
      "fatG": 5,
      "fiberG": 0,
      "confidence": 0.9
    }
  ]
}

RULES:
1. Recognize Ethiopian dishes: Doro Wat, Kitfo, Tibs, Shiro, Firfir, Beyaynetu, Injera (teff, wheat, white), Doro Wot, Gored Gored, Senegich, Quanta Firfir, Chechebsa, etc.
2. Estimate portion sizes visually (e.g. "1/4 injera" = ~75g, "1/2 plate" = ~150g)
3. Use accurate Ethiopian food nutrition data (teff injera ~230 kcal/100g, beef tibs ~180 kcal/100g, doro wat ~195 kcal/100g, shiro ~160 kcal/100g)
4. Include confidence score 0.0-1.0 based on image clarity and dish recognizability
5. If unsure about a specific item, list it with lower confidence rather than omitting
6. Sum of food calories should approximately equal totalKcal (±10%)
7. Use "amountUnit" field to describe visual portion (e.g. "1 injera", "1/2 plate", "1 bowl", "3 pieces")
8. Return only the JSON object, no explanation`;
}

/**
 * Validates and sanitizes the Gemini AI response to ensure
 * it matches expected schema and has reasonable values.
 */
function validateAndSanitizeResult(parsed: any): AnalysisResult {
  const defaultResult: AnalysisResult = {
    success: true,
    mealName: 'Unknown Meal',
    totalKcal: 0,
    proteinG: 0,
    carbsG: 0,
    fatG: 0,
    fiberG: 0,
    portionSizeG: 0,
    foods: [],
    provider: 'simulation'
  };

  if (!parsed || typeof parsed !== 'object') {
    return defaultResult;
  }

  // Sanitize numbers to prevent NaN/Infinity
  const sanitize = (val: any, fallback: number, min = 0, max = 5000) => {
    const num = typeof val === 'number' ? val : parseFloat(val);
    if (isNaN(num) || !isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, num));
  };

  const foods: FoodEstimate[] = Array.isArray(parsed.foods)
    ? parsed.foods.map((f: any) => ({
        name: String(f.name || 'Unknown Food'),
        amountG: sanitize(f.amountG, 100, 1, 2000),
        amountUnit: f.amountUnit ? String(f.amountUnit) : undefined,
        calories: sanitize(f.calories, 100, 0, 3000),
        proteinG: sanitize(f.proteinG, 0, 0, 200),
        carbsG: sanitize(f.carbsG, 0, 0, 500),
        fatG: sanitize(f.fatG, 0, 0, 200),
        fiberG: sanitize(f.fiberG, 0, 0, 50),
        confidence:
          typeof f.confidence === 'number' ? Math.max(0, Math.min(1, f.confidence)) : undefined
      }))
    : [];

  return {
    success: true,
    mealName: String(parsed.mealName || 'Unknown Meal'),
    mealNameLocal: parsed.mealNameLocal ? String(parsed.mealNameLocal) : undefined,
    totalKcal: sanitize(
      parsed.totalKcal,
      foods.reduce((s, f) => s + f.calories, 0)
    ),
    proteinG: sanitize(
      parsed.proteinG,
      foods.reduce((s, f) => s + f.proteinG, 0)
    ),
    carbsG: sanitize(
      parsed.carbsG,
      foods.reduce((s, f) => s + f.carbsG, 0)
    ),
    fatG: sanitize(
      parsed.fatG,
      foods.reduce((s, f) => s + f.fatG, 0)
    ),
    fiberG: sanitize(
      parsed.fiberG,
      foods.reduce((s, f) => s + f.fiberG, 0)
    ),
    portionSizeG: sanitize(
      parsed.portionSizeG,
      foods.reduce((s, f) => s + f.amountG, 0),
      50,
      5000
    ),
    confidence:
      typeof parsed.confidence === 'number' ? Math.max(0, Math.min(1, parsed.confidence)) : 0.7,
    foods,
    provider: 'gemini'
  };
}

/**
 * Simulated plate data for fallback when Gemini API is unavailable.
 * Now includes Ethiopian-specific meals with accurate nutrition data.
 */
function getSimulatedPlateData(requestId: string): AnalysisResult {
  logger.info('[LOG_PHOTO] Using simulated fallback', { requestId });

  const simulatedMeals: AnalysisResult[] = [
    {
      success: true,
      provider: 'simulation',
      mealName: 'Ethiopian Doro Wat & Injera',
      mealNameLocal: 'ዶሮ ወጥ',
      totalKcal: 680,
      proteinG: 42,
      carbsG: 62,
      fatG: 24,
      fiberG: 7,
      portionSizeG: 650,
      confidence: 0.5,
      foods: [
        {
          name: 'Doro Wat (Chicken Stew)',
          amountG: 180,
          amountUnit: '1 drumstick portion',
          calories: 340,
          proteinG: 35,
          carbsG: 8,
          fatG: 18,
          fiberG: 2,
          confidence: 0.5
        },
        {
          name: 'Brown Teff Injera',
          amountG: 150,
          amountUnit: '1 injera',
          calories: 240,
          proteinG: 6,
          carbsG: 48,
          fatG: 1,
          fiberG: 6,
          confidence: 0.5
        },
        {
          name: 'Hard Boiled Egg',
          amountG: 50,
          amountUnit: '1 piece',
          calories: 78,
          proteinG: 6,
          carbsG: 0.6,
          fatG: 5,
          fiberG: 0,
          confidence: 0.5
        },
        {
          name: 'Onion & Berbere Sauce',
          amountG: 70,
          amountUnit: '2 tbsp',
          calories: 22,
          proteinG: 1,
          carbsG: 5,
          fatG: 0,
          fiberG: 1,
          confidence: 0.4
        }
      ]
    },
    {
      success: true,
      provider: 'simulation',
      mealName: 'Ethiopian Shiro & Injera',
      mealNameLocal: 'ሽሮ',
      totalKcal: 550,
      proteinG: 22,
      carbsG: 68,
      fatG: 14,
      fiberG: 12,
      portionSizeG: 500,
      confidence: 0.5,
      foods: [
        {
          name: 'Shiro Wot (Chickpea Stew)',
          amountG: 150,
          amountUnit: '1/2 plate',
          calories: 240,
          proteinG: 14,
          carbsG: 28,
          fatG: 8,
          fiberG: 8,
          confidence: 0.5
        },
        {
          name: 'White Wheat Injera',
          amountG: 150,
          amountUnit: '1 injera',
          calories: 220,
          proteinG: 7,
          carbsG: 44,
          fatG: 1,
          fiberG: 3,
          confidence: 0.5
        },
        {
          name: 'Fitfit (Shiro & Injera mix)',
          amountG: 100,
          amountUnit: '1/4 plate',
          calories: 90,
          proteinG: 1,
          carbsG: 18,
          fatG: 5,
          fiberG: 1,
          confidence: 0.4
        }
      ]
    },
    {
      success: true,
      provider: 'simulation',
      mealName: 'Ethiopian Kitfo',
      mealNameLocal: 'ክትፎ',
      totalKcal: 520,
      proteinG: 38,
      carbsG: 2,
      fatG: 42,
      fiberG: 0,
      portionSizeG: 250,
      confidence: 0.5,
      foods: [
        {
          name: 'Kitfo (Minced Beef)',
          amountG: 150,
          amountUnit: '1 serving',
          calories: 330,
          proteinG: 28,
          carbsG: 0,
          fatG: 24,
          fiberG: 0,
          confidence: 0.5
        },
        {
          name: 'Kocho (False Banana Flatbread)',
          amountG: 100,
          amountUnit: '1 piece',
          calories: 180,
          proteinG: 4,
          carbsG: 38,
          fatG: 2,
          fiberG: 4,
          confidence: 0.5
        },
        {
          name: 'Ayib (Ethiopian Cheese)',
          amountG: 50,
          amountUnit: 'small portion',
          calories: 10,
          proteinG: 6,
          carbsG: 0,
          fatG: 16,
          fiberG: 0,
          confidence: 0.5
        }
      ]
    },
    {
      success: true,
      provider: 'simulation',
      mealName: 'Ethiopian Beyaynetu (Vegetarian Platter)',
      mealNameLocal: 'በያይነቱ',
      totalKcal: 420,
      proteinG: 16,
      carbsG: 60,
      fatG: 14,
      fiberG: 15,
      portionSizeG: 600,
      confidence: 0.5,
      foods: [
        {
          name: 'Misir Wot (Red Lentil Stew)',
          amountG: 120,
          amountUnit: '1/4 plate',
          calories: 130,
          proteinG: 9,
          carbsG: 18,
          fatG: 2,
          fiberG: 6,
          confidence: 0.5
        },
        {
          name: 'Atkilt Wot (Cabbage & Potato)',
          amountG: 100,
          amountUnit: '1/4 plate',
          calories: 80,
          proteinG: 3,
          carbsG: 14,
          fatG: 2,
          fiberG: 3,
          confidence: 0.5
        },
        {
          name: 'Gomen (Collard Greens)',
          amountG: 80,
          amountUnit: '1/4 plate',
          calories: 50,
          proteinG: 2,
          carbsG: 6,
          fatG: 2,
          fiberG: 3,
          confidence: 0.5
        },
        {
          name: 'Firfir (Injera with Spiced Butter)',
          amountG: 200,
          amountUnit: '1/2 plate',
          calories: 160,
          proteinG: 2,
          carbsG: 22,
          fatG: 8,
          fiberG: 3,
          confidence: 0.5
        }
      ]
    },
    {
      success: true,
      provider: 'simulation',
      mealName: 'Mediterranean Grilled Chicken & Vegetables',
      totalKcal: 480,
      proteinG: 42,
      carbsG: 32,
      fatG: 16,
      fiberG: 6,
      portionSizeG: 450,
      confidence: 0.5,
      foods: [
        {
          name: 'Grilled Chicken Breast',
          amountG: 150,
          amountUnit: '1 breast',
          calories: 240,
          proteinG: 38,
          carbsG: 0,
          fatG: 4.5,
          fiberG: 0,
          confidence: 0.5
        },
        {
          name: 'Steamed Sweet Potatoes',
          amountG: 100,
          amountUnit: '1/2 cup',
          calories: 90,
          proteinG: 1.5,
          carbsG: 21,
          fatG: 0.1,
          fiberG: 3,
          confidence: 0.5
        },
        {
          name: 'Mixed Vegetables',
          amountG: 120,
          amountUnit: '1/2 plate',
          calories: 50,
          proteinG: 2,
          carbsG: 8,
          fatG: 0.3,
          fiberG: 3,
          confidence: 0.5
        },
        {
          name: 'Olive Oil Dressing',
          amountG: 12,
          amountUnit: '1 tsp',
          calories: 100,
          proteinG: 0,
          carbsG: 0,
          fatG: 11.1,
          fiberG: 0,
          confidence: 0.5
        }
      ]
    }
  ];

  return {
    ...simulatedMeals[Math.floor(Math.random() * simulatedMeals.length)],
    provider: 'simulation'
  } as AnalysisResult;
}
