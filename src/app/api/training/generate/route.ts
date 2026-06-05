import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { generateTrainingProgram } from '@/lib/ai/training-program-generator';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimitResponse = await rejectIfAiRateLimited(session.user.id);
    if (rateLimitResponse) return rateLimitResponse;

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: { profile: true }
    });

    if (!user?.profile) {
      return NextResponse.json({ error: 'Complete onboarding first' }, { status: 400 });
    }

    const { profile } = user;

    // Archive existing active programs
    await prisma.trainingProgram.updateMany({
      where: { userId: session.user.id, status: 'active' },
      data: { status: 'archived' }
    });

    // Generate via service with fallback
    const generated = await generateTrainingProgram(session.user.id, {
      userName: user.name ?? 'User',
      goal: profile.goal ?? 'HEALTHY',
      experience: (profile.experience as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') ?? 'BEGINNER',
      daysPerWeek: profile.trainingDaysPerWeek ?? 3,
      location: profile.workoutLocation ?? 'GYM',
      equipment: profile.equipment ?? [],
      injuries: profile.injuries ?? '',
      preferredTime: profile.preferredWorkoutTime ?? 'morning',
      weightKg: profile.weightKg ?? 70
    });

    // Calculate start date (next Monday)
    const today = new Date();
    const daysToMonday = (8 - today.getDay()) % 7 || 7;
    const startDate = new Date(today);
    startDate.setDate(today.getDate() + daysToMonday);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 28);

    const program = await prisma.$transaction(
      async (tx) => {
        const prog = await tx.trainingProgram.create({
          data: {
            userId: session.user.id,
            name: generated.programName,
            goal: profile.goal ?? 'HEALTHY',
            totalWeeks: 4,
            daysPerWeek: profile.trainingDaysPerWeek ?? 3,
            startDate,
            endDate,
            status: 'active',
            generalNotes: generated.generalNotes,
            aiModel: `${generated.provider}:${generated.model}`
          }
        });

        for (const sess of generated.sessions) {
          const weekOffset = (sess.weekNumber - 1) * 7;
          const dayOffset = sess.dayOfWeek - 1;
          const scheduledDate = new Date(startDate);
          scheduledDate.setDate(startDate.getDate() + weekOffset + dayOffset);

          const trainingSession = await tx.trainingSession.create({
            data: {
              programId: prog.id,
              userId: session.user.id,
              weekNumber: sess.weekNumber,
              dayOfWeek: sess.dayOfWeek,
              scheduledDate,
              sessionType: sess.sessionType,
              durationMin: sess.durationMin,
              intensityLevel: sess.intensityLevel || 'MODERATE',
              estimatedKcalBurn: sess.estimatedKcalBurn || 0,
              warmupNotes: sess.warmupNotes,
              cooldownNotes: sess.cooldownNotes,
              status: 'SCHEDULED'
            }
          });

          if (sess.exercises.length > 0) {
            await tx.sessionExercise.createMany({
              data: sess.exercises.map((ex, idx) => ({
                sessionId: trainingSession.id,
                exerciseName: ex.exerciseName,
                primaryMuscles: ex.primaryMuscles,
                secondaryMuscles: ex.secondaryMuscles,
                sets: ex.sets,
                repsTarget: ex.repsTarget,
                restSeconds: ex.restSeconds,
                tempo: ex.tempo,
                notes: ex.notes,
                orderIndex: idx
              }))
            });
          }
        }

        return prog;
      },
      {
        timeout: 30000
      }
    );

    return NextResponse.json({
      success: true,
      programId: program.id,
      programName: generated.programName,
      totalSessions: generated.sessions.length,
      startDate,
      endDate
    });
  } catch (err) {
    logger.error('[TRAINING_GENERATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to generate training program' }, { status: 500 });
  }
}
