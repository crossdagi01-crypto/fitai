import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sessionId, durationMinActual, notes } = await req.json();

    const trainingSession = await prisma.trainingSession.findFirst({
      where: { id: sessionId, userId: session.user.id }
    });
    if (!trainingSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // 1. Calculate calorie burn dynamically
    const setsCount = await prisma.exerciseLog.count({
      where: { sessionId }
    });
    const duration = durationMinActual || trainingSession.durationMin || 45;
    const caloriesBurned = Math.round(duration * 6 + setsCount * 8);

    await prisma.trainingSession.update({
      where: { id: sessionId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        durationMinActual,
        notes,
        estimatedKcalBurn: caloriesBurned
      }
    });

    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id }
    });

    if (profile) {
      const lastWorkout = profile.lastWorkoutAt;
      const today = new Date();
      const isConsecutive =
        lastWorkout && today.getTime() - lastWorkout.getTime() < 2 * 24 * 60 * 60 * 1000;

      const newStreak = isConsecutive ? (profile.currentStreak ?? 0) + 1 : 1;
      const baseTdee = profile.tdee || 2000;
      const newDynamicTdee = baseTdee + caloriesBurned;

      await prisma.userProfile.update({
        where: { userId: session.user.id },
        data: {
          currentStreak: newStreak,
          longestStreak: Math.max(profile.longestStreak ?? 0, newStreak),
          lastWorkoutAt: today,
          totalWorkouts: (profile.totalWorkouts ?? 0) + 1,
          dynamicTdee: newDynamicTdee,
          lastTdeeSyncAt: today
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error('[TRAINING_COMPLETE_SESSION_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
