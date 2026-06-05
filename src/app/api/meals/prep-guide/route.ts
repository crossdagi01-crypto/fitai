import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getMealPrepGuide } from '@/lib/advanced-meal-planner';

// GET /api/meals/prep-guide?mealPlanId=... - get meal prep guide
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const mealPlanId = searchParams.get('mealPlanId');

    if (!mealPlanId) {
      return NextResponse.json({ error: 'Missing mealPlanId' }, { status: 400 });
    }

    const guide = await getMealPrepGuide(mealPlanId);
    return NextResponse.json({ success: true, ...guide });
  } catch (err: any) {
    logger.error('[PREP_GUIDE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to generate prep guide' }, { status: 500 });
  }
}
