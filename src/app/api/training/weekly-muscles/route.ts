import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { getMusclesForExercise, type MuscleGroup } from '@/lib/exercise-muscle-map';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(today);
    weekStart.setDate(diff);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    weekEnd.setHours(0, 0, 0, 0);

    const sessions = await prisma.trainingSession.findMany({
      where: {
        userId: session.user.id,
        scheduledDate: {
          gte: weekStart,
          lt: weekEnd
        }
      },
      include: {
        exercises: {
          orderBy: { orderIndex: 'asc' }
        },
        logs: true
      }
    });

    const muscleSets = {} as Record<MuscleGroup, number>;
    const muscleDetails = {} as Record<
      MuscleGroup,
      { exerciseName: string; sets: number; reps: number; weight: number | null }[]
    >;

    for (const s of sessions) {
      if (s.logs.length > 0) {
        const exerciseLogs = {} as Record<string, typeof s.logs>;
        for (const log of s.logs) {
          if (!exerciseLogs[log.exerciseName]) {
            exerciseLogs[log.exerciseName] = [];
          }
          exerciseLogs[log.exerciseName].push(log);
        }

        for (const [exerciseName, logs] of Object.entries(exerciseLogs)) {
          const muscles = getMusclesForExercise(exerciseName);
          const completedSets = logs.length;
          const totalReps = logs.reduce((acc, log) => acc + log.repsCompleted, 0);
          const avgReps = completedSets > 0 ? Math.round(totalReps / completedSets) : 0;
          const maxWeight = logs.reduce(
            (max, log) => {
              if (log.weightKg === null) return max;
              if (max === null) return log.weightKg;
              return Math.max(max, log.weightKg);
            },
            null as number | null
          );

          for (const m of muscles.primary) {
            muscleSets[m] = (muscleSets[m] || 0) + completedSets;
            if (!muscleDetails[m]) muscleDetails[m] = [];
            muscleDetails[m].push({
              exerciseName,
              sets: completedSets,
              reps: avgReps,
              weight: maxWeight
            });
          }

          for (const m of muscles.secondary) {
            muscleSets[m] = (muscleSets[m] || 0) + completedSets * 0.5;
            if (!muscleDetails[m]) muscleDetails[m] = [];
            muscleDetails[m].push({
              exerciseName,
              sets: completedSets,
              reps: avgReps,
              weight: maxWeight
            });
          }
        }
      } else if (s.status === 'COMPLETED') {
        for (const ex of s.exercises) {
          const muscles = getMusclesForExercise(ex.exerciseName);
          const plannedSets = ex.sets;

          for (const m of muscles.primary) {
            muscleSets[m] = (muscleSets[m] || 0) + plannedSets;
            if (!muscleDetails[m]) muscleDetails[m] = [];
            muscleDetails[m].push({
              exerciseName: ex.exerciseName,
              sets: plannedSets,
              reps: Number(ex.repsTarget.split('-')[0]) || 10,
              weight: null
            });
          }

          for (const m of muscles.secondary) {
            muscleSets[m] = (muscleSets[m] || 0) + plannedSets * 0.5;
            if (!muscleDetails[m]) muscleDetails[m] = [];
            muscleDetails[m].push({
              exerciseName: ex.exerciseName,
              sets: plannedSets,
              reps: Number(ex.repsTarget.split('-')[0]) || 10,
              weight: null
            });
          }
        }
      }
    }

    const primaryMuscles: MuscleGroup[] = [];
    const secondaryMuscles: MuscleGroup[] = [];
    const intensity = {} as Record<MuscleGroup, number>;

    for (const [m, sets] of Object.entries(muscleSets)) {
      const muscle = m as MuscleGroup;
      if (sets > 0) {
        if (sets >= 4) {
          primaryMuscles.push(muscle);
        } else {
          secondaryMuscles.push(muscle);
        }

        if (sets >= 8) {
          intensity[muscle] = 3;
        } else if (sets >= 4) {
          intensity[muscle] = 2;
        } else {
          intensity[muscle] = 1;
        }
      }
    }

    return NextResponse.json({
      success: true,
      weeklyMuscles: {
        primaryMuscles,
        secondaryMuscles,
        intensity,
        details: muscleDetails
      }
    });
  } catch (err: any) {
    // DB offline / paused — return empty muscle map so the UI renders gracefully
    const msg = err?.message ?? '';
    if (
      msg.includes('ENOTFOUND') ||
      msg.includes('tenant/user') ||
      msg.includes("Can't reach database server") ||
      msg.includes('connect ECONNREFUSED')
    ) {
      return NextResponse.json({
        success: true,
        weeklyMuscles: { primaryMuscles: [], secondaryMuscles: [], intensity: {}, details: {} }
      });
    }
    logger.error('[WEEKLY_MUSCLES_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
