import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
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

  const program = await dbSafe(
    () =>
      prisma.trainingProgram.findFirst({
        where: { userId: session.user.id, status: 'active' },
        include: {
          sessions: {
            orderBy: [{ weekNumber: 'asc' }, { dayOfWeek: 'asc' }],
            include: { exercises: { orderBy: { orderIndex: 'asc' } } }
          }
        }
      }),
    null
  );

  if (!program) {
    const pendingProgram = await dbSafe(
      () =>
        prisma.trainingProgram.findFirst({
          where: { userId: session.user.id, status: { in: ['pending_review', 'under_review'] } }
        }),
      null
    );

    const user = await dbSafe(
      () =>
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { profile: { select: { id: true } } }
        }),
      null
    );
    const hasProfile = !!user?.profile;

    if (pendingProgram) {
      return (
        <PageContainer>
          <div className='space-y-8'>
            <div className='rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6 md:p-8 text-center max-w-2xl mx-auto space-y-4 shadow-xs backdrop-blur-xs'>
              <div className='mx-auto w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 animate-pulse'>
                ⏱️
              </div>
              <h2 className='text-xl font-bold text-foreground'>Program Under Coach Review</h2>
              <p className='text-sm text-muted-foreground leading-relaxed'>
                Your newly generated training program (<strong>{pendingProgram.name}</strong>) is
                currently in the review queue. Our certified coaching team is fine-tuning the
                progressive overload targets and safety guidelines. You will receive a notification
                as soon as it is active!
              </p>
              <div className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold'>
                Status: Pending Approval
              </div>
            </div>
            <div className='border-t border-border/10 pt-8'>
              <FeaturedWorkoutShowcase />
            </div>
          </div>
        </PageContainer>
      );
    }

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
  const exerciseLogs = await dbSafe(
    () =>
      prisma.exerciseLog.findMany({
        where: { userId: session.user.id, loggedAt: { gte: since } },
        orderBy: { loggedAt: 'asc' },
        take: 300
      }),
    []
  );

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
