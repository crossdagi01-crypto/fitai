import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const LogSetSchema = z.object({
  sessionId: z.string(),
  exerciseName: z.string(),
  setNumber: z.number(),
  repsCompleted: z.number(),
  weightKg: z.number().nullable(),
  durationSec: z.number().nullable(),
  rpe: z.number().min(1).max(10).nullable()
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = LogSetSchema.parse(body);

    const trainingSession = await prisma.trainingSession.findFirst({
      where: { id: data.sessionId, userId: session.user.id }
    });
    if (!trainingSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const loggedSet = await prisma.exerciseLog.create({
      data: {
        sessionId: data.sessionId,
        userId: session.user.id,
        exerciseName: data.exerciseName,
        setNumber: data.setNumber,
        repsCompleted: data.repsCompleted,
        weightKg: data.weightKg,
        durationSec: data.durationSec,
        rpe: data.rpe,
        loggedAt: new Date()
      }
    });

    return NextResponse.json({ success: true, logId: loggedSet.id });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[TRAINING_LOG_SET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
