import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import {
  analyzeIntegratedFeedback,
  getAdaptationHistory
} from '@/lib/integrated-adaptation-engine';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/plans/adapt
 * Analyze integrated feedback and generate coordinated adaptations
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      weekNumber,
      mealAdherence,
      energyLevel,
      hungerLevel,
      digestiveIssues = false,
      trainingAdherence,
      averageRPE,
      recoveryScore,
      injuryOrPain = false,
      weightChange,
      bodyFatChange,
      strengthGains,
      moodScore
    } = body;

    // Validate required fields
    if (
      weekNumber === undefined ||
      mealAdherence === undefined ||
      energyLevel === undefined ||
      hungerLevel === undefined ||
      trainingAdherence === undefined ||
      averageRPE === undefined ||
      recoveryScore === undefined ||
      weightChange === undefined ||
      moodScore === undefined
    ) {
      return NextResponse.json({ error: 'Missing required feedback fields' }, { status: 400 });
    }

    const recommendations = await analyzeIntegratedFeedback({
      userId: session.user.id,
      weekNumber,
      mealAdherence,
      energyLevel,
      hungerLevel,
      digestiveIssues,
      trainingAdherence,
      averageRPE,
      recoveryScore,
      injuryOrPain,
      weightChange,
      bodyFatChange,
      strengthGains,
      moodScore
    });

    return NextResponse.json({
      success: true,
      recommendations
    });
  } catch (error: any) {
    logger.error('[ADAPT_PLANS_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to analyze feedback' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/plans/adapt
 * Get adaptation history
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const weeks = parseInt(searchParams.get('weeks') || '4');

    const history = await getAdaptationHistory(session.user.id, weeks);

    return NextResponse.json({
      success: true,
      ...history
    });
  } catch (error: any) {
    logger.error('[ADAPTATION_HISTORY_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get adaptation history' },
      { status: 500 }
    );
  }
}
