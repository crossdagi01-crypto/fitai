import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { planGenerator } from '@/lib/ai/integrated-plan-generator';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/plans/meal/generate
 * Generate AI-powered meal plan using recipe database
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimitResponse = await rejectIfAiRateLimited(session.user.id);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await req.json();
    const { weekNumber = 1, startDate, preferences = {} } = body;

    // Validate required fields
    if (!startDate) {
      return NextResponse.json({ error: 'startDate is required' }, { status: 400 });
    }

    logger.info('[MEAL_PLAN_GENERATE] Starting generation for user', { userId: session.user.id });

    // Generate meal plan using AI + recipe database
    const mealPlan = await planGenerator.generateMealPlan({
      userId: session.user.id,
      weekNumber,
      startDate: new Date(startDate),
      preferences: {
        cuisines: preferences.cuisines || [],
        maxCookTime: preferences.maxCookTime,
        mealCount: preferences.mealCount || 3
      }
    });

    logger.info('[MEAL_PLAN_GENERATE] ✅ Meal plan generated successfully');

    return NextResponse.json({
      success: true,
      mealPlan: {
        id: mealPlan.id,
        weekNumber: mealPlan.weekNumber,
        startDate: mealPlan.startDate,
        status: mealPlan.status,
        totalKcal: mealPlan.totalKcal,
        proteinG: mealPlan.proteinG,
        carbsG: mealPlan.carbsG,
        fatG: mealPlan.fatG,
        shoppingList: mealPlan.shoppingList,
        notes: mealPlan.notes,
        meals: mealPlan.meals
      }
    });
  } catch (error: any) {
    logger.error('[MEAL_PLAN_GENERATE_ERROR]', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to generate meal plan',
        details: error.stack
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/plans/meal/generate
 * Get generation status or history
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's recent meal plans
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const mealPlans = await prisma.mealPlan.findMany({
      where: { userId: session.user.id },
      include: {
        meals: {
          include: {
            foods: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    await prisma.$disconnect();

    return NextResponse.json({
      success: true,
      mealPlans
    });
  } catch (error: any) {
    logger.error('[MEAL_PLAN_HISTORY_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get meal plan history' },
      { status: 500 }
    );
  }
}
