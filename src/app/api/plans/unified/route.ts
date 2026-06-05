import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { generateUnifiedPlan, syncExistingPlans } from '@/lib/unified-plan-builder';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/plans/unified
 * Generate unified meal and training plan with synchronization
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
    const {
      weeks = 4,
      syncTrainingWithNutrition = true,
      periodizationType = 'undulating',
      carbCyclingEnabled = true,
      startDate
    } = body;

    const result = await generateUnifiedPlan({
      userId: session.user.id,
      weeks,
      syncTrainingWithNutrition,
      periodizationType,
      carbCyclingEnabled,
      startDate: startDate ? new Date(startDate) : undefined
    });

    return NextResponse.json({
      success: true,
      ...result
    });
  } catch (error: any) {
    logger.error('[UNIFIED_PLAN_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate unified plan' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/plans/unified
 * Sync existing meal and training plans
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await syncExistingPlans(session.user.id);

    return NextResponse.json({
      success: true,
      ...result
    });
  } catch (error: any) {
    logger.error('[SYNC_PLANS_ERROR]', error);
    return NextResponse.json({ error: error.message || 'Failed to sync plans' }, { status: 500 });
  }
}
