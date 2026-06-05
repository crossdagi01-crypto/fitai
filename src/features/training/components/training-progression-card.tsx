'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { IconTrendingUp, IconBarbell, IconChevronDown } from '@tabler/icons-react';
import { TrendingUp, Award, Activity } from 'lucide-react';

interface ExerciseLogEntry {
  exerciseName: string;
  loggedAt: string; // ISO date
  setsCompleted: number;
  repsActual: string;
  weightKg: number | null;
  durationSec: number | null;
}

interface Props {
  logs: ExerciseLogEntry[];
}

// Compute estimated 1RM using Epley formula: weight * (1 + reps/30)
function epley1RM(weightKg: number, reps: number): number {
  if (reps === 0) return weightKg;
  return weightKg * (1 + reps / 30);
}

// Volume = sets * reps * weight
function computeVolume(e: ExerciseLogEntry): number {
  const reps = parseInt(e.repsActual.split('-')[0] ?? '0', 10) || 0;
  return e.setsCompleted * reps * (e.weightKg ?? 0);
}

const EXERCISE_COLORS = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899', '#ef4444'];

export function TrainingProgressionCard({ logs }: Props) {
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Get unique exercises from logs
  const exercises = useMemo(() => {
    const map = new Map<string, ExerciseLogEntry[]>();
    for (const log of logs) {
      if (!map.has(log.exerciseName)) map.set(log.exerciseName, []);
      map.get(log.exerciseName)!.push(log);
    }
    // Sort by how many log entries (most-logged first)
    return Array.from(map.entries())
      .toSorted((a, b) => b[1].length - a[1].length)
      .map(([name, entries]) => ({
        name,
        entries: entries.toSorted(
          (a, b) => new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime()
        )
      }));
  }, [logs]);

  const activeExercise = selectedExercise
    ? exercises.find((e) => e.name === selectedExercise)
    : exercises[0];

  // Build time series for selected exercise
  const timeSeries = useMemo(() => {
    if (!activeExercise) return [];
    return activeExercise.entries.map((e) => {
      const reps = parseInt(e.repsActual.split('-')[0] ?? '1', 10) || 1;
      const weight = e.weightKg ?? 0;
      return {
        date: new Date(e.loggedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        volume: Math.round(computeVolume(e)),
        oneRM: Math.round(epley1RM(weight, reps) * 10) / 10,
        weight,
        reps
      };
    });
  }, [activeExercise]);

  // PR for each exercise
  const prList = useMemo(
    () =>
      exercises
        .map((ex) => {
          const best = ex.entries.reduce(
            (best, e) => {
              const reps = parseInt(e.repsActual.split('-')[0] ?? '1', 10) || 1;
              const rm = epley1RM(e.weightKg ?? 0, reps);
              return rm > best.rm ? { rm, weight: e.weightKg ?? 0, reps } : best;
            },
            { rm: 0, weight: 0, reps: 0 }
          );
          return { name: ex.name, ...best, sessions: ex.entries.length };
        })
        .sort((a, b) => b.sessions - a.sessions),
    [exercises]
  );

  const displayedPRs = showAll ? prList : prList.slice(0, 5);

  if (logs.length === 0) {
    return (
      <Card className='border-dashed border-2 bg-card/40 border-border/40 backdrop-blur-sm shadow-xs rounded-2xl'>
        <CardContent className='flex flex-col items-center py-12 text-center gap-3'>
          <IconBarbell size={36} className='text-muted-foreground/40 animate-pulse' />
          <p className='text-sm font-black text-foreground'>No progression logs registered yet</p>
          <p className='text-xs text-muted-foreground max-w-xs'>
            Begin completing sets and logging weights inside your workout splits to start
            visualizing your progressive strength curve!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className='space-y-5'>
      {/* Exercise selector buttons tray */}
      <div className='flex gap-2 overflow-x-auto pb-1.5 scrollbar-none'>
        {exercises.slice(0, 10).map((ex, i) => {
          const isSelected = (selectedExercise ?? exercises[0]?.name) === ex.name;
          return (
            <button
              key={ex.name}
              onClick={() => setSelectedExercise(ex.name)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-black transition-all duration-200 border ${
                isSelected
                  ? 'bg-gradient-to-r from-primary via-brand-500 to-indigo-500 border-primary/20 text-white shadow-md scale-102 font-black'
                  : 'bg-muted/40 border-border/30 hover:bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {ex.name}
            </button>
          );
        })}
      </div>

      {/* Grid of Progression Visualizers */}
      <div className='grid gap-5 md:grid-cols-2'>
        {/* Progression Area Chart */}
        {activeExercise && timeSeries.length > 0 && (
          <Card className='overflow-hidden border border-border/40 bg-card/60 backdrop-blur-sm shadow-lg rounded-2xl relative'>
            <div className='absolute -top-16 -left-16 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none' />
            <CardContent className='p-5'>
              <div className='mb-4 flex items-start justify-between'>
                <div>
                  <p className='text-muted-foreground text-[9px] font-black uppercase tracking-wider'>
                    Volume Load progression
                  </p>
                  <p className='text-foreground font-black text-xs mt-0.5 truncate max-w-[200px] sm:max-w-xs'>
                    {activeExercise.name}
                  </p>
                </div>
                <div className='flex items-center gap-1 px-2.5 py-1 bg-primary/10 border border-primary/25 rounded-lg text-primary text-[10px] font-black'>
                  <TrendingUp size={12} className='stroke-[2.5]' />
                  <span>{activeExercise.entries.length} Sessions logged</span>
                </div>
              </div>

              {timeSeries.length > 1 ? (
                <ResponsiveContainer width='100%' height={165}>
                  <AreaChart
                    data={timeSeries}
                    margin={{ top: 10, right: 10, left: -22, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id='volProgGrad' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='5%' stopColor='var(--primary, #3b82f6)' stopOpacity={0.35} />
                        <stop offset='95%' stopColor='var(--primary, #3b82f6)' stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray='4 4' stroke='rgba(255,255,255,0.06)' />
                    <XAxis
                      dataKey='date'
                      tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.75)', fontWeight: 'bold' }}
                      stroke='rgba(255,255,255,0.15)'
                    />
                    <YAxis
                      tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.75)', fontWeight: 'bold' }}
                      tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                      stroke='rgba(255,255,255,0.15)'
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'rgba(15, 15, 25, 0.95)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        borderRadius: 16,
                        fontSize: 11,
                        color: '#fff',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
                        backdropFilter: 'blur(10px)'
                      }}
                      formatter={(v: number) => [`${v.toLocaleString()} kg·reps`, 'Total Volume']}
                    />
                    <Area
                      type='monotone'
                      dataKey='volume'
                      stroke='var(--primary, #3b82f6)'
                      strokeWidth={3}
                      fillOpacity={1}
                      fill='url(#volProgGrad)'
                      dot={{
                        r: 4,
                        fill: 'var(--primary, #3b82f6)',
                        strokeWidth: 2,
                        stroke: 'hsl(var(--card))'
                      }}
                      activeDot={{ r: 6, strokeWidth: 0, fill: '#ff7a00' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className='h-[165px] flex items-center justify-center text-center py-8'>
                  <p className='text-xs text-muted-foreground font-semibold'>
                    Log at least 2 sessions to generate volume curve splits.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 1RM Progress BarChart */}
        {activeExercise && timeSeries.length > 0 && (
          <Card className='overflow-hidden border border-border/40 bg-card/60 backdrop-blur-sm shadow-lg rounded-2xl relative'>
            <div className='absolute -top-16 -right-16 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none' />
            <CardContent className='p-5'>
              <div className='mb-4'>
                <p className='text-muted-foreground text-[9px] font-black uppercase tracking-wider'>
                  Estimated 1RM strength progression
                </p>
                <p className='text-foreground font-black text-xs mt-0.5'>
                  Peak force outputs over time
                </p>
              </div>

              {timeSeries.length > 1 ? (
                <ResponsiveContainer width='100%' height={165}>
                  <BarChart data={timeSeries} margin={{ top: 10, right: 10, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray='4 4' stroke='rgba(255,255,255,0.06)' />
                    <XAxis
                      dataKey='date'
                      tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.75)', fontWeight: 'bold' }}
                      stroke='rgba(255,255,255,0.15)'
                    />
                    <YAxis
                      tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.75)', fontWeight: 'bold' }}
                      tickFormatter={(v) => `${v}kg`}
                      stroke='rgba(255,255,255,0.15)'
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'rgba(15, 15, 25, 0.95)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        borderRadius: 16,
                        fontSize: 11,
                        color: '#fff',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
                        backdropFilter: 'blur(10px)'
                      }}
                      formatter={(v: number) => [`${v} kg`, 'Est. One Rep Max']}
                    />
                    <Bar dataKey='oneRM' radius={[6, 6, 0, 0]}>
                      {timeSeries.map((_, i) => (
                        <Cell
                          key={i}
                          fill={
                            i === timeSeries.length - 1
                              ? 'var(--primary, #3b82f6)'
                              : 'rgba(59, 130, 246, 0.18)'
                          }
                          stroke={i === timeSeries.length - 1 ? 'none' : 'rgba(59, 130, 246, 0.3)'}
                          strokeWidth={1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className='h-[165px] flex items-center justify-center text-center py-8'>
                  <p className='text-xs text-muted-foreground font-semibold'>
                    Complete multiple logs to track 1RM peaks.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Personal Records Table */}
      <Card className='border border-border/40 bg-card/60 backdrop-blur-sm shadow-md rounded-2xl overflow-hidden'>
        <CardHeader className='pb-3 border-b border-border/10 bg-muted/10 p-5 flex flex-row items-center justify-between gap-4'>
          <CardTitle className='text-xs font-black uppercase text-foreground flex items-center gap-2 m-0'>
            <Award size={15} className='text-amber-500 stroke-[2.5]' />
            <span>Personal Records (PRs)</span>
          </CardTitle>
          <Badge
            variant='outline'
            className='border-amber-500/30 text-amber-500 bg-amber-500/5 font-black text-[9px] uppercase tracking-wider'
          >
            All-Time Bests
          </Badge>
        </CardHeader>

        <CardContent className='p-5'>
          <div className='space-y-2.5'>
            {displayedPRs.map((pr, i) => (
              <div
                key={pr.name}
                className='flex items-center gap-3.5 bg-muted/20 border border-border/10 p-3 rounded-xl hover:border-border/30 transition-all duration-200'
              >
                <div
                  className='w-2.5 h-2.5 rounded-full shrink-0'
                  style={{ background: EXERCISE_COLORS[i % EXERCISE_COLORS.length] }}
                />
                <div className='flex-1 min-w-0'>
                  <p className='text-xs font-black text-foreground truncate'>{pr.name}</p>
                  <p className='text-[9px] text-muted-foreground font-bold uppercase tracking-wider'>
                    {pr.sessions} sessions logged
                  </p>
                </div>
                <div className='text-right shrink-0'>
                  {pr.weight > 0 ? (
                    <>
                      <p className='text-xs font-black text-foreground tabular-nums'>
                        {pr.weight}kg × {pr.reps}
                      </p>
                      <p className='text-[9px] text-muted-foreground font-bold mt-0.5'>
                        ~{Math.round(pr.rm)}kg 1RM Est.
                      </p>
                    </>
                  ) : (
                    <p className='text-xs font-black text-foreground'>{pr.reps} reps</p>
                  )}
                </div>
              </div>
            ))}

            {prList.length > 5 && (
              <button
                onClick={() => setShowAll((s) => !s)}
                className='w-full text-center py-2.5 bg-muted/20 border border-border/10 hover:border-border/20 text-[11px] text-primary hover:text-primary/90 font-black rounded-xl transition-all flex items-center justify-center gap-1 mt-1.5 focus:outline-none'
              >
                <span>{showAll ? 'Collapse' : `View all ${prList.length} exercises`}</span>
                <IconChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${showAll ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
