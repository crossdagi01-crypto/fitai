import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getCarbCyclingPlan } from '@/lib/advanced-meal-planner';

// GET /api/meals/carb-cycling - get carb cycling plan
export async function GET(_req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const plan = await getCarbCyclingPlan(session.user.id);
    return NextResponse.json({ success: true, ...plan });
  } catch (err) {
    logger.error('[CARB_CYCLING_ERROR]', err);
    return NextResponse.json({ error: 'Failed to get carb cycling plan' }, { status: 500 });
  }
}
