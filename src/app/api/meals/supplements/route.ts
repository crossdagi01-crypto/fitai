import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getSupplementRecommendations } from '@/lib/advanced-meal-planner';

// GET /api/meals/supplements - get supplement recommendations
export async function GET(_req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const recommendations = await getSupplementRecommendations(session.user.id);
    return NextResponse.json({ success: true, ...recommendations });
  } catch (err) {
    logger.error('[SUPPLEMENTS_ERROR]', err);
    return NextResponse.json(
      { error: 'Failed to get supplement recommendations' },
      { status: 500 }
    );
  }
}
