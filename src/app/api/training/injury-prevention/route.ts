import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { assessInjuryRisk } from '@/lib/injury-prevention';

// GET /api/training/injury-prevention — real-time biometric risk assessment (Gap #17)
// Analyzes 7 days of ProgressLog (energy, sleep, mood, HR) to detect overtraining
// and return a deload recommendation with specific actions.
export async function GET(_req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const result = await assessInjuryRisk(session.user.id);

    return NextResponse.json({
      success: true,
      ...result,
      generatedAt: new Date().toISOString()
    });
  } catch (err) {
    logger.error('[INJURY_PREVENTION_ERROR]', err);
    return NextResponse.json(
      { error: 'Failed to get injury prevention recommendations' },
      { status: 500 }
    );
  }
}
