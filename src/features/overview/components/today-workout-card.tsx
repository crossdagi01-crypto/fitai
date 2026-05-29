'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Moon, Dumbbell, Play, CheckCircle2, Timer } from 'lucide-react';

interface Exercise {
  exerciseName: string;
  sets: number | null;
  repsTarget: string | null;
  primaryMuscles: string[];
}

interface Session {
  sessionType: string | null;
  durationMin: number | null;
  exercises: Exercise[];
  status: string;
}

interface Props {
  session: Session | null;
  programGoal: string;
  hasActiveProgram?: boolean;
}

const SESSION_TYPE_LABELS: Record<string, { label: string; bg: string; text: string }> = {
  PUSH: { label: 'Push Day', bg: 'bg-orange-500/10', text: 'text-orange-400' },
  PULL: { label: 'Pull Day', bg: 'bg-purple-500/10', text: 'text-purple-400' },
  LEGS: { label: 'Leg Day', bg: 'bg-emerald-500/10', text: 'text-emerald-400' },
  FULL_BODY: { label: 'Full Body', bg: 'bg-cyan-500/10', text: 'text-cyan-400' },
  UPPER: { label: 'Upper Body', bg: 'bg-blue-500/10', text: 'text-blue-400' },
  LOWER: { label: 'Lower Body', bg: 'bg-indigo-500/10', text: 'text-indigo-400' },
  CARDIO: { label: 'Cardio Track', bg: 'bg-rose-500/10', text: 'text-rose-400' },
  HIIT: { label: 'HIIT Session', bg: 'bg-red-500/10', text: 'text-red-400' },
  REST: { label: 'Rest & Recover', bg: 'bg-zinc-500/10', text: 'text-zinc-400' }
};

export function TodayWorkoutCard({ session, programGoal, hasActiveProgram = true }: Props) {
  if (!hasActiveProgram) {
    return (
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col justify-between p-5 space-y-4'>
        {/* Header */}
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-primary/5 text-primary border border-primary/10'>
            <Dumbbell size={14} className='stroke-[2.5]' />
          </div>
          <h3 className='text-sm font-bold text-foreground'>Today&apos;s Workout</h3>
        </div>

        {/* No Active Program State */}
        <div className='rounded-xl border border-dashed border-border/20 bg-background/25 py-8 px-4 text-center flex flex-col items-center justify-center'>
          <div className='w-11 h-11 rounded-full bg-primary/5 border border-primary/10 flex items-center justify-center text-primary/80 mb-3 animate-pulse'>
            <Dumbbell size={20} className='stroke-[2.5]' />
          </div>
          <h4 className='text-sm font-bold text-foreground'>No Active Program</h4>
          <p className='text-xs text-muted-foreground/75 mt-1 max-w-[240px] leading-normal'>
            You don&apos;t have an active training program. Generate your personalized plan to start
            tracking workouts!
          </p>
          <Button
            size='sm'
            asChild
            className='mt-4 bg-primary text-primary-foreground font-bold text-[10px] h-8 rounded-lg'
          >
            <Link href='/dashboard/training'>Generate Training Plan</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col justify-between p-5 space-y-4'>
        {/* Header */}
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-primary/5 text-primary border border-primary/10'>
            <Dumbbell size={14} className='stroke-[2.5]' />
          </div>
          <h3 className='text-sm font-bold text-foreground'>Today&apos;s Workout</h3>
        </div>

        {/* Rest Day State */}
        <div className='rounded-xl border border-dashed border-border/20 bg-background/25 py-8 px-4 text-center flex flex-col items-center justify-center'>
          <div className='w-11 h-11 rounded-full bg-primary/5 border border-primary/10 flex items-center justify-center text-primary/80 mb-3 animate-pulse'>
            <Moon size={20} className='stroke-[2.5]' />
          </div>
          <h4 className='text-sm font-bold text-foreground'>Rest & Recovery Day</h4>
          <p className='text-xs text-muted-foreground/75 mt-1 max-w-[240px] leading-normal'>
            Muscle repair and recovery are critical phases of the program. Relax, hydrate, and enjoy
            your break.
          </p>
        </div>
      </div>
    );
  }

  const typeInfo = session.sessionType
    ? (SESSION_TYPE_LABELS[session.sessionType] ?? {
        label: session.sessionType,
        bg: 'bg-primary/10',
        text: 'text-primary'
      })
    : { label: 'Active Session', bg: 'bg-primary/10', text: 'text-primary' };

  const isCompleted = session.status === 'COMPLETED';

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col justify-between p-5 space-y-4'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-primary/5 text-primary border border-primary/10'>
            <Dumbbell size={14} className='stroke-[2.5]' />
          </div>
          <h3 className='text-sm font-bold text-foreground flex items-center gap-1.5'>
            <span>{typeInfo.label}</span>
            {session.durationMin && (
              <span className='text-[10px] font-semibold text-muted-foreground/60 flex items-center gap-0.5 uppercase tracking-wider'>
                <Timer size={10} />
                {session.durationMin}m
              </span>
            )}
          </h3>
        </div>

        {isCompleted ? (
          <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 py-0.5 px-2.5 rounded-full text-[10px] font-bold'>
            <CheckCircle2 size={10} className='mr-1 inline-block' /> Completed
          </Badge>
        ) : (
          <Button
            size='sm'
            asChild
            className='bg-gradient-to-r from-primary to-purple-600 hover:opacity-95 shadow-md shadow-primary/10 text-white text-[10px] font-bold h-7 px-3.5 rounded-lg'
          >
            <Link href='/dashboard/workout' className='flex items-center gap-1'>
              <Play size={10} fill='currentColor' />
              <span>Start</span>
            </Link>
          </Button>
        )}
      </div>

      {/* Exercises list */}
      <div className='space-y-2 max-h-[220px] overflow-y-auto pr-0.5'>
        {session.exercises.slice(0, 4).map((ex, i) => (
          <div
            key={i}
            className='flex items-center justify-between gap-3 text-xs bg-muted/15 border border-border/10 rounded-xl p-3'
          >
            <div className='min-w-0'>
              <p className='font-semibold text-foreground truncate'>{ex.exerciseName}</p>
              <p className='text-[10px] font-medium text-muted-foreground truncate mt-0.5'>
                {ex.primaryMuscles.join(', ')}
              </p>
            </div>
            <div className='text-right shrink-0'>
              <p className='font-bold text-foreground tabular-nums'>
                {ex.sets ?? '?'}{' '}
                <span className='text-[9px] font-bold text-muted-foreground/50'>×</span>{' '}
                {ex.repsTarget ?? '?'}
              </p>
              <p className='text-[9px] font-bold text-muted-foreground/60 uppercase'>Sets</p>
            </div>
          </div>
        ))}
        {session.exercises.length > 4 && (
          <p className='text-[10px] font-semibold text-muted-foreground/50 text-center uppercase tracking-widest pt-1'>
            +{session.exercises.length - 4} more exercises in plan
          </p>
        )}
      </div>
    </div>
  );
}
