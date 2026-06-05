import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getStrengthCurveAnalysis } from '@/lib/advanced-training';

// GET /api/training/strength-curve?exerciseId=... - get strength curve analysis
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const exerciseId = searchParams.get('exerciseId');

    if (!exerciseId) {
      return NextResponse.json({ error: 'Missing exerciseId' }, { status: 400 });
    }

    const analysis = await getStrengthCurveAnalysis(session.user.id, exerciseId);
    return NextResponse.json({ success: true, ...analysis });
  } catch (err) {
    logger.error('[STRENGTH_CURVE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to get strength curve analysis' }, { status: 500 });
  }
}
