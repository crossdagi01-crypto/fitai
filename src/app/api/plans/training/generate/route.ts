import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { planGenerator } from '@/lib/ai/integrated-plan-generator';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/plans/training/generate
 * Generate AI-powered training plan using exercise database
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
    const { programName = 'Custom Training Program', totalWeeks = 4, startDate } = body;

    // Validate required fields
    if (!startDate) {
      return NextResponse.json({ error: 'startDate is required' }, { status: 400 });
    }

    logger.info('[TRAINING_PLAN_GENERATE] Starting generation for user', {
      userId: session.user.id
    });

    // Generate training plan using AI + exercise database
    const trainingProgram = await planGenerator.generateTrainingPlan({
      userId: session.user.id,
      programName,
      totalWeeks,
      startDate: new Date(startDate)
    });

    logger.info('[TRAINING_PLAN_GENERATE] ✅ Training plan generated successfully');

    return NextResponse.json({
      success: true,
      trainingProgram: {
        id: trainingProgram.id,
        name: trainingProgram.name,
        goal: trainingProgram.goal,
        totalWeeks: trainingProgram.totalWeeks,
        daysPerWeek: trainingProgram.daysPerWeek,
        startDate: trainingProgram.startDate,
        status: trainingProgram.status,
        generalNotes: trainingProgram.generalNotes,
        sessions: trainingProgram.sessions
      }
    });
  } catch (error: any) {
    logger.error('[TRAINING_PLAN_GENERATE_ERROR]', error);
    return NextResponse.json(
      {
        error: error.message || 'Failed to generate training plan',
        details: error.stack
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/plans/training/generate
 * Get generation status or history
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's recent training programs
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();

    const trainingPrograms = await prisma.trainingProgram.findMany({
      where: { userId: session.user.id },
      include: {
        sessions: {
          include: {
            exercises: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    await prisma.$disconnect();

    return NextResponse.json({
      success: true,
      trainingPrograms
    });
  } catch (error: any) {
    logger.error('[TRAINING_PLAN_HISTORY_ERROR]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get training plan history' },
      { status: 500 }
    );
  }
}
