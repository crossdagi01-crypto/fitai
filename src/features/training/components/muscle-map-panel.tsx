'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { MuscleGroup } from '@/lib/exercise-muscle-map';
import { CustomIcons } from '@/components/custom-icons';

const ThreeBodyViewer = dynamic(() => import('./three-body-viewer'), {
  ssr: false,
  loading: () => (
    <div className='w-full h-[360px] rounded-xl border border-white/5 bg-gradient-to-br from-black/40 via-[#0B0D17]/60 to-black/40 backdrop-blur-md flex flex-col items-center justify-center gap-2 text-sm text-cyan-400/80 animate-pulse font-mono tracking-widest'>
      INITIALIZING HOLOGRAPHIC SCANNER...
    </div>
  )
});

interface Props {
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  compact?: boolean;
}

const MUSCLE_LABELS: Partial<Record<MuscleGroup, string>> = {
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

// react-muscle-highlighter uses its own muscle string format
const TO_HIGHLIGHTER: Partial<Record<MuscleGroup, string>> = {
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComp = React.ComponentType<any>;

function MuscleHighlighterWrapper({
  primaryMuscles,
  secondaryMuscles
}: {
  primaryMuscles: string[];
  secondaryMuscles: string[];
}) {
  const [Comp, setComp] = useState<AnyComp | null>(null);

  useEffect(() => {
    import('react-muscle-highlighter')
      .then((mod) => {
        // Try common export names
        const Comp =
          mod.default ??
          (mod as Record<string, unknown>).MuscleHighlighter ??
          Object.values(mod)[0];
        if (Comp) setComp(() => Comp as AnyComp);
      })
      .catch(() => {
        /* library unavailable */
      });
  }, []);

  if (!Comp) return null;

  // Map input muscles to Highlighter data format: { slug: string, color: string }
  const highlighterData: Array<{ slug: string; color: string }> = [];

  primaryMuscles.forEach((slug) => {
    if (slug) {
      highlighterData.push({ slug, color: '#4F8EF7' });
    }
  });

  secondaryMuscles.forEach((slug) => {
    if (slug) {
      highlighterData.push({ slug, color: '#7B5EA7' });
    }
  });

  return (
    <Comp
      data={highlighterData}
      side='front'
      gender='male'
      colors={['#7B5EA7', '#4F8EF7']}
      border='none'
      defaultFill='#181824'
      defaultStroke='#2c2d3c'
      defaultStrokeWidth={1}
      scale={1.2}
    />
  );
}

export function MuscleMapPanel({ primaryMuscles, secondaryMuscles, compact = false }: Props) {
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');

  const uniquePrimary = Array.from(new Set(primaryMuscles));
  const uniqueSecondary = Array.from(new Set(secondaryMuscles)).filter(
    (m) => !uniquePrimary.includes(m)
  );

  const allWorked = [...uniquePrimary, ...uniqueSecondary];

  if (allWorked.length === 0) {
    return compact ? null : (
      <Card>
        <CardHeader className='pb-2'>
          <CardTitle className='text-sm flex items-center gap-1.5'>
            <CustomIcons.Strength size={14} /> Muscles Worked
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className='text-center py-4 text-sm text-muted-foreground'>
            Complete a set to see muscle activation
          </p>
        </CardContent>
      </Card>
    );
  }

  const highlighterPrimary = uniquePrimary
    .map((m) => TO_HIGHLIGHTER[m])
    .filter(Boolean) as string[];

  const highlighterSecondary = uniqueSecondary
    .map((m) => TO_HIGHLIGHTER[m])
    .filter(Boolean) as string[];

  // For 3D mapping, translate names nicely
  const primaryLabels = uniquePrimary.map((m) => MUSCLE_LABELS[m] ?? m);
  const secondaryLabels = uniqueSecondary.map((m) => MUSCLE_LABELS[m] ?? m);

  return (
    <Card>
      {!compact && (
        <CardHeader className='pb-2 flex flex-row items-center justify-between space-y-0'>
          <CardTitle className='text-sm flex items-center gap-1.5'>
            <CustomIcons.Strength size={14} /> Muscles Being Worked
          </CardTitle>
          <div className='flex items-center gap-1.5 p-0.5 rounded-full bg-zinc-900 border border-white/5'>
            <button
              onClick={() => setViewMode('3d')}
              className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full transition-all duration-300 ${
                viewMode === '3d'
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              3D
            </button>
            <button
              onClick={() => setViewMode('2d')}
              className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full transition-all duration-300 ${
                viewMode === '2d'
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-[0_0_10px_rgba(6,182,212,0.25)]'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              2D
            </button>
          </div>
        </CardHeader>
      )}

      <CardContent className={compact ? 'p-4' : 'pt-0'}>
        {compact && (
          <div className='flex items-center justify-between mb-3'>
            <span className='text-xs font-semibold text-zinc-300'>Target Regions</span>
            <div className='flex items-center gap-1 p-0.5 rounded-full bg-zinc-900 border border-white/5'>
              <button
                onClick={() => setViewMode('3d')}
                className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full transition-all duration-300 ${
                  viewMode === '3d'
                    ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                3D
              </button>
              <button
                onClick={() => setViewMode('2d')}
                className={`px-2.5 py-0.5 text-[10px] font-semibold rounded-full transition-all duration-300 ${
                  viewMode === '2d'
                    ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                2D
              </button>
            </div>
          </div>
        )}

        {/* Muscle chips */}
        <div className='flex flex-wrap gap-1.5 mb-4'>
          {uniquePrimary.map((m) => (
            <span
              key={m}
              className='rounded-full border border-[#4F8EF7]/30 bg-[#4F8EF7]/15 px-3 py-1 text-xs font-semibold text-[#4F8EF7]'
            >
              {MUSCLE_LABELS[m] ?? m}
            </span>
          ))}
          {uniqueSecondary.map((m) => (
            <span
              key={m}
              className='rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground'
            >
              {MUSCLE_LABELS[m] ?? m}
            </span>
          ))}
        </div>

        {/* Display either 3D or 2D visualization based on toggled state */}
        <div className='mt-2 overflow-hidden rounded-xl'>
          {viewMode === '3d' ? (
            <ThreeBodyViewer primaryMuscles={primaryLabels} secondaryMuscles={secondaryLabels} />
          ) : (
            <div className='flex justify-center py-4 bg-black/20 rounded-xl border border-white/5'>
              <MuscleHighlighterWrapper
                primaryMuscles={highlighterPrimary}
                secondaryMuscles={highlighterSecondary}
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
