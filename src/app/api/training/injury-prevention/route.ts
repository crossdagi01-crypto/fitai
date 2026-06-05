import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getInjuryPreventionRecommendations } from '@/lib/advanced-training';

// GET /api/training/injury-prevention - get injury prevention recommendations
export async function GET(_req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const recommendations = await getInjuryPreventionRecommendations(session.user.id);
    return NextResponse.json({ success: true, recommendations });
  } catch (err) {
    logger.error('[INJURY_PREVENTION_ERROR]', err);
    return NextResponse.json(
      { error: 'Failed to get injury prevention recommendations' },
      { status: 500 }
    );
  }
}
