import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { ProgramOverview } from '@/features/training/components/program-overview';
import { AdvancedTrainingFeatures } from '@/features/training/components/advanced-training-features';
import { TrainingProgressionCard } from '@/features/training/components/training-progression-card';
import { NoProgramCta } from '@/features/training/components/no-program-cta';
import { FeaturedWorkoutShowcase } from '@/features/training/components/featured-workout-showcase';

export const metadata: Metadata = {
  title: 'My Program — FitLife AI',
  description: 'Your personalized training program overview and progress visualization'
};

export default async function TrainingProgramPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const program = await prisma.trainingProgram.findFirst({
    where: { userId: session.user.id, status: 'active' },
    include: {
      sessions: {
        orderBy: [{ weekNumber: 'asc' }, { dayOfWeek: 'asc' }],
        include: {
          exercises: { orderBy: { orderIndex: 'asc' } }
        }
      }
    }
  });

  if (!program) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { profile: { select: { id: true } } }
    });
    const hasProfile = !!user?.profile;

    return (
      <PageContainer>
        <div className='space-y-8'>
          <NoProgramCta hasProfile={hasProfile} />
          <div className='border-t border-border/10 pt-8'>
            <FeaturedWorkoutShowcase />
          </div>
        </div>
      </PageContainer>
    );
  }

  // Build muscle group volume map from all sessions' exercises
  const muscleSetMap: Record<string, number> = {};
  for (const session of program.sessions) {
    for (const ex of session.exercises) {
      for (const muscle of ex.primaryMuscles) {
        muscleSetMap[muscle] = (muscleSetMap[muscle] ?? 0) + ex.sets;
      }
    }
  }

  // Completed sessions per week
  const weekCompletion: Record<number, { total: number; done: number }> = {};
  for (const s of program.sessions) {
    if (!weekCompletion[s.weekNumber]) {
      weekCompletion[s.weekNumber] = { total: 0, done: 0 };
    }
    weekCompletion[s.weekNumber].total += 1;
    if (s.status === 'COMPLETED') weekCompletion[s.weekNumber].done += 1;
  }

  // Fetch exercise logs (last 60 days for progression charts)
  const since = new Date();
  since.setDate(since.getDate() - 60);
  const exerciseLogs = await prisma.exerciseLog.findMany({
    where: { userId: session.user.id, loggedAt: { gte: since } },
    orderBy: { loggedAt: 'asc' },
    take: 300
  });

  return (
    <PageContainer>
      <div className='space-y-8'>
        <div>
          <h1 className='text-2xl font-bold'>{program.name}</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            {program.totalWeeks}-week program · {program.daysPerWeek} days/week ·{' '}
            {program.goal.replace('_', ' ')}
          </p>
        </div>
        <ProgramOverview
          program={{
            id: program.id,
            name: program.name,
            goal: program.goal,
            totalWeeks: program.totalWeeks,
            daysPerWeek: program.daysPerWeek,
            startDate: program.startDate?.toISOString() ?? null
          }}
          sessions={program.sessions.map((s) => ({
            id: s.id,
            weekNumber: s.weekNumber,
            dayOfWeek: s.dayOfWeek,
            sessionType: s.sessionType,
            durationMin: s.durationMin,
            estimatedKcalBurn: s.estimatedKcalBurn,
            warmupNotes: s.warmupNotes,
            cooldownNotes: s.cooldownNotes,
            status: s.status,
            scheduledDate: s.scheduledDate.toISOString(),
            exercises: s.exercises.map((ex) => ({
              exerciseName: ex.exerciseName,
              primaryMuscles: ex.primaryMuscles,
              sets: ex.sets,
              repsTarget: ex.repsTarget
            }))
          }))}
          muscleVolumeMap={muscleSetMap}
          weekCompletion={Object.entries(weekCompletion).map(([week, data]) => ({
            week: parseInt(week),
            total: data.total,
            done: data.done
          }))}
        />

        {/* Progression charts section */}
        <div className='space-y-4'>
          <div>
            <h2 className='text-lg font-bold'>Progression & PRs</h2>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Volume trends and personal records from your last 60 days
            </p>
          </div>
          <TrainingProgressionCard
            logs={exerciseLogs.map((e) => ({
              exerciseName: e.exerciseName,
              loggedAt: e.loggedAt.toISOString(),
              setsCompleted: 1,
              repsActual: e.repsCompleted.toString(),
              weightKg: e.weightKg,
              durationSec: e.durationSec
            }))}
          />
        </div>

        <AdvancedTrainingFeatures />
        <FeaturedWorkoutShowcase />
      </div>
    </PageContainer>
  );
}
