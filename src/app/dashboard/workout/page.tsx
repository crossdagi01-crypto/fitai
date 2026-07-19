import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { WorkoutPageClient } from '@/features/training/components/workout-page-client';

export default async function WorkoutPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const todaySession = await dbSafe(
    () =>
      prisma.trainingSession.findFirst({
        where: {
          userId: session.user.id,
          scheduledDate: { gte: today, lt: tomorrow },
          status: { in: ['SCHEDULED', 'IN_PROGRESS'] }
        },
        include: { exercises: { orderBy: { orderIndex: 'asc' } } }
      }),
    null
  );

  const exerciseNames = todaySession ? todaySession.exercises.map((ex) => ex.exerciseName) : [];

  const lastLogs =
    exerciseNames.length > 0
      ? await dbSafe(
          () =>
            prisma.exerciseLog.findMany({
              where: { userId: session.user.id, exerciseName: { in: exerciseNames } },
              orderBy: { loggedAt: 'desc' }
            }),
          []
        )
      : [];

  // Group by exercise name
  const logsByExercise: Record<string, typeof lastLogs> = {};
  for (const log of lastLogs) {
    if (!logsByExercise[log.exerciseName]) {
      logsByExercise[log.exerciseName] = [];
    }
    logsByExercise[log.exerciseName].push(log);
  }

  // Extract reference sets for the most recent session of each exercise
  const referenceSetsMap: Record<
    string,
    Array<{ setNumber: number; repsCompleted: number; weightKg: number | null }>
  > = {};
  for (const name of exerciseNames) {
    const logs = logsByExercise[name] || [];
    if (logs.length > 0) {
      const mostRecentSessionId = logs[0].sessionId;
      const sessionLogs = logs
        .filter((l) => l.sessionId === mostRecentSessionId)
        .toSorted((a, b) => a.setNumber - b.setNumber);

      referenceSetsMap[name] = sessionLogs.map((l) => ({
        setNumber: l.setNumber,
        repsCompleted: l.repsCompleted,
        weightKg: l.weightKg
      }));
    } else {
      referenceSetsMap[name] = [];
    }
  }

  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  const weekSessions = await dbSafe(
    () =>
      prisma.trainingSession.findMany({
        where: { userId: session.user.id, scheduledDate: { gte: weekStart, lt: weekEnd } },
        orderBy: { scheduledDate: 'asc' },
        select: {
          id: true,
          scheduledDate: true,
          sessionType: true,
          status: true,
          durationMin: true,
          dayOfWeek: true
        }
      }),
    []
  );

  const hasProgram = await dbSafe(
    () =>
      prisma.trainingProgram.findFirst({ where: { userId: session.user.id, status: 'active' } }),
    null
  );

  return (
    <PageContainer>
      <WorkoutPageClient
        todaySession={
          todaySession
            ? {
                id: todaySession.id,
                sessionType: todaySession.sessionType,
                durationMin: todaySession.durationMin,
                warmupNotes: todaySession.warmupNotes ?? '',
                cooldownNotes: todaySession.cooldownNotes ?? '',
                status: todaySession.status,
                exercises: todaySession.exercises.map((ex) => ({
                  exerciseName: ex.exerciseName,
                  primaryMuscles: ex.primaryMuscles,
                  secondaryMuscles: ex.secondaryMuscles,
                  sets: ex.sets,
                  repsTarget: ex.repsTarget,
                  restSeconds: ex.restSeconds,
                  tempo: ex.tempo ?? '',
                  notes: ex.notes,
                  lastSessionSets: referenceSetsMap[ex.exerciseName] || []
                }))
              }
            : null
        }
        weekSessions={weekSessions.map((s) => ({
          ...s,
          scheduledDate: s.scheduledDate.toISOString(),
          status: s.status
        }))}
        hasProgram={!!hasProgram}
      />
    </PageContainer>
  );
}
