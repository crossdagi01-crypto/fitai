'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import TodayWorkoutScreen from './today-workout-screen';
import type { WorkoutSession } from './today-workout-screen';
import { CustomIcons } from '@/components/custom-icons';
import { Icons } from '@/components/icons';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATUS_COLORS = {
  SCHEDULED: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  COMPLETED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  SKIPPED: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
} as const;

interface WeekSession {
  id: string;
  scheduledDate: Date | string;
  sessionType: string;
  status: string;
  durationMin: number;
  dayOfWeek: number;
}

interface Props {
  todaySession: (WorkoutSession & { status: string }) | null;
  weekSessions: WeekSession[];
  hasProgram: boolean;
}

export function WorkoutPageClient({ todaySession, weekSessions, hasProgram }: Props) {
  const router = useRouter();
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [generating, setGenerating] = useState(false);

  async function handleGenerateProgram() {
    setGenerating(true);
    try {
      const res = await fetch('/api/training/generate', { method: 'POST' });
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  }

  // Show full workout screen when session is active
  if (activeSession) {
    return <TodayWorkoutScreen session={activeSession} />;
  }

  // No program at all
  if (!hasProgram) {
    return (
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>My Workout</h1>
          <p className='text-muted-foreground text-sm mt-1'>
            Let AI build your personalized training program
          </p>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className='bg-gradient-to-br from-[#4F8EF7]/5 to-[#7B5EA7]/5 border-dashed'>
            <CardContent className='flex flex-col items-center py-12 text-center gap-4'>
              <CustomIcons.Barbell size={64} className='opacity-80' />
              <div>
                <h2 className='text-xl font-bold'>No Training Program Yet</h2>
                <p className='text-muted-foreground text-sm mt-2 max-w-xs'>
                  Generate a 4-week progressive overload program tailored to your goals and
                  experience level
                </p>
              </div>
              <Button
                className='bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white px-8'
                onClick={handleGenerateProgram}
                disabled={generating}
              >
                {generating ? (
                  <>
                    <span className='mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent inline-block' />
                    Generating with AI...
                  </>
                ) : (
                  <span className='flex items-center gap-2'>
                    <CustomIcons.Lightning size={16} /> Generate My Program
                  </span>
                )}
              </Button>
              <p className='text-xs text-muted-foreground'>
                Takes ~30 seconds · Powered by Gemini 2.5 Flash
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>My Workout</h1>
          <p className='text-muted-foreground text-sm mt-1'>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>
        <Button variant='outline' size='sm' onClick={handleGenerateProgram} disabled={generating}>
          {generating ? 'Generating...' : '↺ New Program'}
        </Button>
      </div>

      {/* Week schedule strip */}
      <div className='grid grid-cols-7 gap-1'>
        {DAY_NAMES.map((day, i) => {
          const daySession = weekSessions.find((s) => s.dayOfWeek === i + 1);
          const isToday =
            new Date().getDay() === ((i + 1) % 7) + 1 - 1 ||
            (i === 6 && new Date().getDay() === 0) ||
            i === (new Date().getDay() + 6) % 7;

          return (
            <div
              key={day}
              className={`rounded-xl p-2 text-center transition-all ${
                isToday
                  ? 'bg-gradient-to-b from-[#4F8EF7]/20 to-[#7B5EA7]/10 border border-[#4F8EF7]/30'
                  : 'bg-muted/40'
              }`}
            >
              <p
                className={`text-xs font-medium ${isToday ? 'text-[#4F8EF7]' : 'text-muted-foreground'}`}
              >
                {day}
              </p>
              <div className='mt-1'>
                {daySession ? (
                  <div
                    className={`mx-auto h-2 w-2 rounded-full ${
                      daySession.status === 'COMPLETED'
                        ? 'bg-green-500'
                        : daySession.status === 'SCHEDULED'
                          ? 'bg-[#4F8EF7]'
                          : 'bg-gray-300'
                    }`}
                  />
                ) : (
                  <div className='mx-auto h-2 w-2 rounded-full bg-muted' />
                )}
              </div>
              {daySession && (
                <p className='mt-1 text-[10px] text-muted-foreground leading-tight'>
                  {daySession.sessionType.split('_')[0]}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Today's session */}
      {todaySession ? (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className='overflow-hidden'>
            <div className='bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] p-5 text-white'>
              <div className='flex items-start justify-between'>
                <div>
                  <p className='text-sm font-medium text-white/70'>Today&apos;s Session</p>
                  <h2 className='text-xl font-bold mt-0.5'>
                    {todaySession.sessionType.replace(/_/g, ' ')}
                  </h2>
                  <p className='text-sm text-white/80 mt-1'>
                    {todaySession.exercises.length} exercises · {todaySession.durationMin} min
                  </p>
                </div>
                <Badge
                  className={STATUS_COLORS[todaySession.status as keyof typeof STATUS_COLORS] ?? ''}
                >
                  {todaySession.status}
                </Badge>
              </div>

              {/* Exercise preview chips */}
              <div className='mt-4 flex flex-wrap gap-1.5'>
                {todaySession.exercises.slice(0, 4).map((ex, i) => (
                  <span
                    key={i}
                    className='rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white'
                  >
                    {ex.exerciseName}
                  </span>
                ))}
                {todaySession.exercises.length > 4 && (
                  <span className='rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white'>
                    +{todaySession.exercises.length - 4} more
                  </span>
                )}
              </div>
            </div>

            <CardContent className='p-4'>
              {todaySession.status === 'COMPLETED' ? (
                <div className='flex items-center justify-center gap-2 py-3 text-green-600'>
                  <Icons.circleCheck size={22} />
                  <span className='font-semibold'>Session completed!</span>
                </div>
              ) : (
                <Button
                  className='w-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white h-12 text-base font-semibold'
                  onClick={() => setActiveSession(todaySession)}
                >
                  Start Workout →
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <Card>
          <CardContent className='flex flex-col items-center py-10 text-center gap-3'>
            <CustomIcons.Sleep size={56} className='opacity-70' />
            <div>
              <h3 className='font-semibold'>Rest Day</h3>
              <p className='text-sm text-muted-foreground mt-1'>
                No workout scheduled today. Recover well!
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rest of week */}
      {weekSessions.length > 0 && (
        <div className='space-y-2'>
          <h3 className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>
            This Week
          </h3>
          {weekSessions.map((s) => (
            <div
              key={s.id}
              className='flex items-center justify-between rounded-lg border bg-card px-4 py-3'
            >
              <div>
                <p className='text-sm font-medium'>
                  {DAY_NAMES[(s.dayOfWeek - 1) % 7]} — {s.sessionType.replace(/_/g, ' ')}
                </p>
                <p className='text-xs text-muted-foreground'>{s.durationMin} min</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  STATUS_COLORS[s.status as keyof typeof STATUS_COLORS] ??
                  'bg-muted text-muted-foreground'
                }`}
              >
                {s.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
