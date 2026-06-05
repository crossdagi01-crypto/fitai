import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { adaptTrainingProgram } from '@/lib/advanced-training';
import { z } from 'zod';

const AdaptSchema = z.object({
  sessionId: z.string(),
  performanceMetrics: z.object({
    rpe: z.number().min(1).max(10),
    completionRate: z.number().min(0).max(100),
    formQuality: z.number().min(0).max(100),
    recoveryScore: z.number().min(1).max(10)
  }),
  feedback: z.string().max(500).default('')
});

// POST /api/training/adapt - adapt training based on performance
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = AdaptSchema.parse(body);

    const result = await adaptTrainingProgram({
      userId: session.user.id,
      ...data
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[TRAINING_ADAPT_ERROR]', err);
    return NextResponse.json({ error: 'Failed to adapt training program' }, { status: 500 });
  }
}
