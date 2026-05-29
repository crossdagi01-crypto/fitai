'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import type { MuscleGroup } from '@/lib/exercise-muscle-map';
import { Slug, ExtendedBodyPart } from 'react-muscle-highlighter';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';

const ThreeBodyViewer = dynamic(() => import('@/features/training/components/three-body-viewer'), {
  ssr: false,
  loading: () => (
    <div className='w-full h-[360px] rounded-xl border border-white/5 bg-gradient-to-br from-black/40 via-[#0B0D17]/60 to-black/40 backdrop-blur-md flex flex-col items-center justify-center gap-2 text-xs text-cyan-400/80 animate-pulse font-mono tracking-widest'>
      CALIBRATING HOLOGRAPHIC SCANNER...
    </div>
  )
});

const TwoBodyHighlighter = dynamic(() => import('./two-body-highlighter'), {
  ssr: false,
  loading: () => (
    <div className='w-full h-[360px] rounded-xl border border-white/5 bg-gradient-to-br from-black/40 via-[#0B0D17]/60 to-black/40 backdrop-blur-md flex flex-col items-center justify-center gap-2 text-xs text-cyan-400/80 animate-pulse font-mono tracking-widest'>
      INITIALIZING SVG MESH...
    </div>
  )
});

interface Props {
  userId: string;
}

interface ExerciseLog {
  exerciseName: string;
  sets: number;
  reps: number;
  weight: number | null;
}

interface WeeklyMusclesData {
  success: boolean;
  weeklyMuscles: {
    primaryMuscles: MuscleGroup[];
    secondaryMuscles: MuscleGroup[];
    intensity: Record<MuscleGroup, number>;
    details: Record<MuscleGroup, ExerciseLog[]>;
  };
}

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  front_deltoid: 'Front Delt',
  mid_deltoid: 'Mid Delt',
  rear_deltoid: 'Rear Delt',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearm: 'Forearms',
  upper_back: 'Upper Back',
  lower_back: 'Lower Back',
  abs: 'Abs',
  obliques: 'Obliques',
  trapezius: 'Traps',
  latissimus_dorsi: 'Lats',
  rhomboids: 'Rhomboids',
  quad: 'Quads',
  hamstring: 'Hamstrings',
  glutes: 'Glutes',
  adductors: 'Adductors',
  abductors: 'Abductors',
  calves: 'Calves'
};

const TO_HIGHLIGHTER: Record<MuscleGroup, Slug> = {
  chest: 'chest',
  front_deltoid: 'deltoids',
  mid_deltoid: 'deltoids',
  rear_deltoid: 'deltoids',
  biceps: 'biceps',
  triceps: 'triceps',
  forearm: 'forearm',
  upper_back: 'upper-back',
  lower_back: 'lower-back',
  abs: 'abs',
  obliques: 'obliques',
  trapezius: 'trapezius',
  latissimus_dorsi: 'upper-back',
  rhomboids: 'upper-back',
  quad: 'quadriceps',
  hamstring: 'hamstring',
  glutes: 'gluteal',
  adductors: 'adductors',
  abductors: 'gluteal',
  calves: 'calves'
};

export function WeeklyMuscleMap({ userId }: Props) {
  const [data, setData] = useState<WeeklyMusclesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | null>(null);

  useEffect(() => {
    async function fetchWeeklyMuscles() {
      try {
        setLoading(true);
        const res = await fetch('/api/training/weekly-muscles');
        if (res.ok) {
          const json = await res.json();
          setData(json);
          // Set initial selected muscle to first primary if exists
          if (json?.weeklyMuscles?.primaryMuscles?.length > 0) {
            setSelectedMuscle(json.weeklyMuscles.primaryMuscles[0]);
          } else if (json?.weeklyMuscles?.secondaryMuscles?.length > 0) {
            setSelectedMuscle(json.weeklyMuscles.secondaryMuscles[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch weekly muscles', err);
      } finally {
        setLoading(false);
      }
    }
    fetchWeeklyMuscles();
  }, [userId]);

  if (loading) {
    return (
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-6 h-[460px] flex flex-col items-center justify-center gap-3 shadow-[0_8px_32px_rgba(0,0,0,0.04)]'>
        <div className='relative w-10 h-10 flex items-center justify-center'>
          <div className='absolute inset-0 rounded-full border-t-2 border-primary animate-spin' />
          <div className='absolute inset-1 rounded-full border-b-2 border-purple-500 animate-spin-reverse' />
        </div>
        <span className='text-[10px] font-mono font-bold text-muted-foreground tracking-widest uppercase animate-pulse'>
          Calibrating Scanner...
        </span>
      </div>
    );
  }

  const primaryMuscles: MuscleGroup[] = data?.weeklyMuscles?.primaryMuscles ?? [];
  const secondaryMuscles: MuscleGroup[] = data?.weeklyMuscles?.secondaryMuscles ?? [];
  const intensity: Record<MuscleGroup, number> =
    data?.weeklyMuscles?.intensity ?? ({} as Record<MuscleGroup, number>);
  const details: Record<MuscleGroup, ExerciseLog[]> =
    data?.weeklyMuscles?.details ?? ({} as Record<MuscleGroup, ExerciseLog[]>);

  const allWorked = [...primaryMuscles, ...secondaryMuscles];

  if (allWorked.length === 0) {
    return (
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-6 h-[460px] flex flex-col items-center justify-center text-center shadow-[0_8px_32px_rgba(0,0,0,0.04)]'>
        <div className='w-12 h-12 rounded-full border border-border/20 bg-muted/20 flex items-center justify-center mb-4 text-muted-foreground/60'>
          <CustomIcons.Strength size={20} />
        </div>
        <h4 className='text-sm font-bold text-foreground'>No Activity Detected</h4>
        <p className='text-xs text-muted-foreground mt-1.5 max-w-[240px] leading-normal'>
          Log your training sessions or completed sets this week to calibrate biometric sensors.
        </p>
      </div>
    );
  }

  // Translate to highlighter format
  const slugMap: Record<string, { slug: Slug; color: string; intensity: number }> = {};
  (Object.keys(intensity) as MuscleGroup[]).forEach((muscle) => {
    const slug = TO_HIGHLIGHTER[muscle];
    if (!slug) return;
    const isPrimary = primaryMuscles.includes(muscle);
    const color = isPrimary ? '#00e5ff' : '#9d4edd';
    const level = intensity[muscle];

    if (
      !slugMap[slug] ||
      (isPrimary && slugMap[slug].color !== '#00e5ff') ||
      level > slugMap[slug].intensity
    ) {
      slugMap[slug] = { slug, color, intensity: level };
    }
  });
  const highlighterData = Object.values(slugMap);

  // Translate labels for 3D model
  const primaryLabels = primaryMuscles.map((m) => MUSCLE_LABELS[m] ?? m);
  const secondaryLabels = secondaryMuscles.map((m) => MUSCLE_LABELS[m] ?? m);

  const handleBodyPartPress = (part: ExtendedBodyPart) => {
    const slug = part.slug;
    if (!slug) return;
    const matchingMuscles = (Object.keys(TO_HIGHLIGHTER) as MuscleGroup[]).filter(
      (m) => TO_HIGHLIGHTER[m] === slug
    );
    const workedMuscle = matchingMuscles.find((m) => !!details[m]);
    if (workedMuscle) {
      setSelectedMuscle(workedMuscle);
    } else if (matchingMuscles.length > 0) {
      setSelectedMuscle(matchingMuscles[0]);
    }
  };

  const selectedLogs = selectedMuscle ? (details[selectedMuscle as MuscleGroup] ?? []) : [];

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm shadow-[0_8px_32px_rgba(0,0,0,0.04)] overflow-hidden'>
      {/* Header */}
      <div className='px-5 pt-5 pb-3 flex items-center justify-between gap-4 border-b border-border/10'>
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60'>
            Biometric Diagnostics
          </p>
          <h3 className='text-base font-bold text-foreground mt-0.5 flex items-center gap-1.5'>
            <span className='w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse' />
            <span>Weekly Muscle Activation</span>
          </h3>
        </div>

        {/* Toggle 3D / 2D */}
        <div className='flex items-center gap-1 p-0.5 rounded-lg bg-muted/40 border border-border/10'>
          <button
            onClick={() => setViewMode('3d')}
            className={`px-3 py-1 text-[9px] font-bold tracking-widest rounded-md transition-all duration-300 ${
              viewMode === '3d'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            3D VIEW
          </button>
          <button
            onClick={() => setViewMode('2d')}
            className={`px-3 py-1 text-[9px] font-bold tracking-widest rounded-md transition-all duration-300 ${
              viewMode === '2d'
                ? 'bg-primary text-white shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            2D SCAN
          </button>
        </div>
      </div>

      <div className='p-5 space-y-4'>
        {/* Model Container */}
        <div className='relative overflow-hidden rounded-xl bg-zinc-950/40 border border-border/10'>
          {viewMode === '3d' ? (
            <ThreeBodyViewer primaryMuscles={primaryLabels} secondaryMuscles={secondaryLabels} />
          ) : (
            <div className='relative w-full h-[360px] md:h-[420px] flex items-center justify-center py-2 bg-gradient-to-br from-black/40 via-[#0B0D17]/60 to-black/40 backdrop-blur-md select-none'>
              {/* Scanline premium aesthetic effect */}
              <div className='absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-20 rounded-xl' />

              <TwoBodyHighlighter
                data={highlighterData}
                side={side}
                gender={gender}
                colors={['#9d4edd', '#00e5ff']}
                onBodyPartPress={handleBodyPartPress}
              />

              {/* 2D Orientation / Gender controls */}
              <div className='absolute bottom-3 left-3 flex flex-col gap-1.5'>
                {/* Gender Toggle */}
                <div className='flex items-center gap-1 p-0.5 rounded-md bg-black/50 border border-white/5 backdrop-blur-sm'>
                  <button
                    onClick={() => setGender('male')}
                    className={`p-1 rounded text-zinc-400 hover:text-white transition-all ${
                      gender === 'male'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : ''
                    }`}
                    title='Male Model'
                  >
                    M
                  </button>
                  <button
                    onClick={() => setGender('female')}
                    className={`p-1 rounded text-zinc-400 hover:text-white transition-all ${
                      gender === 'female'
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        : ''
                    }`}
                    title='Female Model'
                  >
                    F
                  </button>
                </div>
              </div>

              <div className='absolute bottom-3 right-3 flex flex-col gap-1.5'>
                {/* Side Toggle */}
                <div className='flex items-center gap-1 p-0.5 rounded-md bg-black/50 border border-white/5 backdrop-blur-sm'>
                  <button
                    onClick={() => setSide('front')}
                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded text-zinc-400 hover:text-white transition-all ${
                      side === 'front'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : ''
                    }`}
                  >
                    FRONT
                  </button>
                  <button
                    onClick={() => setSide('back')}
                    className={`px-1.5 py-0.5 text-[9px] font-bold rounded text-zinc-400 hover:text-white transition-all ${
                      side === 'back'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : ''
                    }`}
                  >
                    BACK
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Diagnostic Feed */}
        <div className='space-y-3.5'>
          {/* Target List */}
          <div className='flex flex-wrap gap-1.5'>
            {primaryMuscles.map((m) => (
              <button
                key={m}
                onClick={() => setSelectedMuscle(m)}
                className={`rounded-full border text-[10px] font-bold uppercase tracking-wider px-3 py-1 transition-all ${
                  selectedMuscle === m
                    ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                    : 'border-cyan-500/20 bg-cyan-500/5 text-cyan-400/80 hover:bg-cyan-500/10'
                }`}
              >
                {MUSCLE_LABELS[m] ?? m}
              </button>
            ))}
            {secondaryMuscles.map((m) => (
              <button
                key={m}
                onClick={() => setSelectedMuscle(m)}
                className={`rounded-full border text-[10px] font-bold uppercase tracking-wider px-3 py-1 transition-all ${
                  selectedMuscle === m
                    ? 'border-purple-400/50 bg-purple-500/20 text-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.15)]'
                    : 'border-purple-500/20 bg-purple-500/5 text-purple-400/80 hover:bg-purple-500/10'
                }`}
              >
                {MUSCLE_LABELS[m] ?? m}
              </button>
            ))}
          </div>

          {/* Diagnostic details box */}
          {selectedMuscle ? (
            <div className='rounded-xl border border-white/5 bg-black/20 p-4 space-y-3 relative overflow-hidden'>
              <div className='absolute top-0 right-0 pointer-events-none text-zinc-800/15 font-mono text-4xl font-extrabold uppercase select-none tracking-widest'>
                DIAG
              </div>

              <div className='flex items-center justify-between border-b border-white/5 pb-2'>
                <div className='flex items-center gap-2'>
                  <Icons.activity
                    className={`w-4 h-4 ${primaryMuscles.includes(selectedMuscle) ? 'text-cyan-400 animate-pulse' : 'text-purple-400'}`}
                  />
                  <span className='text-xs font-bold text-zinc-200 uppercase tracking-wide'>
                    {MUSCLE_LABELS[selectedMuscle]} Active Log
                  </span>
                </div>
                <div className='flex items-center gap-1.5'>
                  <span
                    className={`text-[9px] font-mono px-2 py-0.5 rounded-full ${
                      intensity[selectedMuscle as MuscleGroup] === 3
                        ? 'bg-red-500/15 text-red-400 border border-red-500/20'
                        : intensity[selectedMuscle as MuscleGroup] === 2
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                          : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {intensity[selectedMuscle as MuscleGroup] === 3
                      ? 'LEVEL 3 - HIGH'
                      : intensity[selectedMuscle as MuscleGroup] === 2
                        ? 'LEVEL 2 - MEDIUM'
                        : 'LEVEL 1 - LIGHT'}
                  </span>
                </div>
              </div>

              {selectedLogs.length > 0 ? (
                <div className='space-y-2.5 max-h-[140px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800'>
                  {selectedLogs.map((log: ExerciseLog, idx: number) => (
                    <div
                      key={idx}
                      className='flex items-center justify-between text-xs py-1 hover:bg-white/5 rounded px-1.5 transition-colors'
                    >
                      <div className='flex items-center gap-2'>
                        <Icons.sparkles className='w-3.5 h-3.5 text-yellow-500/60' />
                        <span className='font-medium text-zinc-300'>{log.exerciseName}</span>
                      </div>
                      <div className='flex items-center gap-3 font-mono text-[10px] text-zinc-400'>
                        <span>{log.sets} Sets</span>
                        <span>{log.reps} Reps</span>
                        {log.weight !== null && (
                          <span className='text-cyan-400'>{log.weight} kg</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='text-center py-4 text-xs text-zinc-500 italic'>
                  No logged sets. Muscle activation computed from scheduled session status.
                </div>
              )}
            </div>
          ) : (
            <div className='rounded-xl border border-dashed border-white/5 bg-black/10 p-5 text-center text-xs text-zinc-500 italic'>
              Select a muscle region above or click the 2D scan to analyze exercise logs.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
