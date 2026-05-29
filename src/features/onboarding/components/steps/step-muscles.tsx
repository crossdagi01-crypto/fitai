import React from 'react';
import type { OnboardingData } from '../onboarding-wizard';
import { BodyModel } from '../muscles/body-model';
import { ExerciseAttributeValueEnum } from '../muscles/types';
import { Flame, Info, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

const MUSCLE_LABELS: Record<ExerciseAttributeValueEnum, string> = {
  [ExerciseAttributeValueEnum.CHEST]: 'Chest',
  [ExerciseAttributeValueEnum.BACK]: 'Back',
  [ExerciseAttributeValueEnum.BICEPS]: 'Biceps',
  [ExerciseAttributeValueEnum.TRICEPS]: 'Triceps',
  [ExerciseAttributeValueEnum.SHOULDERS]: 'Shoulders',
  [ExerciseAttributeValueEnum.QUADRICEPS]: 'Quads',
  [ExerciseAttributeValueEnum.HAMSTRINGS]: 'Hamstrings',
  [ExerciseAttributeValueEnum.GLUTES]: 'Glutes',
  [ExerciseAttributeValueEnum.CALVES]: 'Calves',
  [ExerciseAttributeValueEnum.ABDOMINALS]: 'Abs (Core)',
  [ExerciseAttributeValueEnum.FOREARMS]: 'Forearms',
  [ExerciseAttributeValueEnum.TRAPS]: 'Traps',
  [ExerciseAttributeValueEnum.OBLIQUES]: 'Obliques'
};

const MUSCLE_DESCRIPTIONS: Record<ExerciseAttributeValueEnum, string> = {
  [ExerciseAttributeValueEnum.CHEST]: 'Pectorals major and minor for upper body pressing power',
  [ExerciseAttributeValueEnum.BACK]: 'Lats, rhomboids, and lower back for wide, strong posture',
  [ExerciseAttributeValueEnum.BICEPS]: 'Elbow flexors for iconic arm aesthetic and pull strength',
  [ExerciseAttributeValueEnum.TRICEPS]: 'Arm extensors making up 60% of total upper arm mass',
  [ExerciseAttributeValueEnum.SHOULDERS]:
    'Anterior, lateral, and posterior deltoids for V-taper look',
  [ExerciseAttributeValueEnum.QUADRICEPS]: 'Front thighs for explosive squats and jumping power',
  [ExerciseAttributeValueEnum.HAMSTRINGS]: 'Back thighs crucial for hinge patterns and speed',
  [ExerciseAttributeValueEnum.GLUTES]:
    'Gluteus maximus/medius for hip extension and athletic power',
  [ExerciseAttributeValueEnum.CALVES]:
    'Lower legs essential for ankle stabilization and calves shape',
  [ExerciseAttributeValueEnum.ABDOMINALS]:
    'Rectus abdominis for high core definition and stabilization',
  [ExerciseAttributeValueEnum.FOREARMS]:
    'Grip strength and forearm mass for heavy compound pulling',
  [ExerciseAttributeValueEnum.TRAPS]: 'Upper back and neck muscles for heavy carrying capacity',
  [ExerciseAttributeValueEnum.OBLIQUES]: 'Rotational core stability and defined side-abs lines'
};

export function StepMuscles({ data, onUpdate }: StepProps) {
  const selectedMuscles = data.targetMuscles || [];

  const handleToggleMuscle = (muscle: ExerciseAttributeValueEnum) => {
    const updated = selectedMuscles.includes(muscle)
      ? selectedMuscles.filter((m) => m !== muscle)
      : [...selectedMuscles, muscle];
    onUpdate({ targetMuscles: updated });
  };

  const handleClearAll = () => {
    onUpdate({ targetMuscles: [] });
  };

  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          Select target muscles <Flame className='h-6 w-6 text-red-500 animate-pulse' />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          Tap discrete muscle outlines in the visualizer below to toggle priority growth focus.
        </p>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-12 gap-6 items-start'>
        {/* Interactive Visualizer Canvas (Anterior/Posterior Side-by-side) */}
        <div className='md:col-span-7 flex flex-col items-center justify-center p-4 border rounded-xl bg-slate-50 dark:bg-zinc-950/40 relative min-h-[350px]'>
          <div className='absolute top-2 left-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-semibold'>
            <Info className='h-3.5 w-3.5' /> Anterior / Posterior Views
          </div>

          {selectedMuscles.length > 0 && (
            <button
              onClick={handleClearAll}
              className='absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-semibold transition'
            >
              <Trash2 className='h-3.5 w-3.5' /> Clear All
            </button>
          )}

          <div className='w-full flex justify-center mt-2'>
            <BodyModel
              gender={data.sex}
              selectedMuscles={selectedMuscles}
              onToggleMuscle={handleToggleMuscle}
            />
          </div>
        </div>

        {/* Selected List Sidebar and Dynamic Details panel */}
        <div className='md:col-span-5 space-y-4'>
          <div className='border rounded-xl p-4 bg-card shadow-sm space-y-3'>
            <div className='flex justify-between items-center border-b pb-2'>
              <span className='font-bold text-sm'>Selected ({selectedMuscles.length})</span>
              {selectedMuscles.length === 0 && (
                <span className='text-xs text-muted-foreground italic'>
                  Priority splits customized
                </span>
              )}
            </div>

            {selectedMuscles.length === 0 ? (
              <div className='text-center py-6 text-muted-foreground text-xs space-y-2'>
                <p>No targeted muscles selected yet.</p>
                <p className='text-[11px] leading-relaxed'>
                  Tip: Clicking muscles on the human diagram configures priority hypertrophy splits
                  in your workout templates.
                </p>
              </div>
            ) : (
              <div className='flex flex-wrap gap-2 max-h-[140px] overflow-y-auto pr-1'>
                {selectedMuscles.map((muscle) => {
                  const label = MUSCLE_LABELS[muscle as ExerciseAttributeValueEnum] || muscle;
                  return (
                    <button
                      key={muscle}
                      onClick={() => handleToggleMuscle(muscle as ExerciseAttributeValueEnum)}
                      className='flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 text-[#4F8EF7] text-xs font-medium border border-blue-200/50 transition-all'
                    >
                      <span>{label}</span>
                      <span className='text-[10px] opacity-70'>✕</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details list of options */}
          <div className='border rounded-xl p-4 bg-card shadow-sm space-y-3'>
            <div className='font-bold text-sm border-b pb-2'>Muscle Dictionary</div>
            <div className='space-y-2 max-h-[220px] overflow-y-auto pr-1'>
              {Object.values(ExerciseAttributeValueEnum).map((muscle) => {
                const label = MUSCLE_LABELS[muscle];
                const desc = MUSCLE_DESCRIPTIONS[muscle];
                const isActive = selectedMuscles.includes(muscle);

                return (
                  <button
                    key={muscle}
                    onClick={() => handleToggleMuscle(muscle)}
                    className={cn(
                      'w-full text-left p-2 rounded-lg border text-xs transition flex items-center justify-between gap-3',
                      isActive
                        ? 'border-[#4F8EF7] bg-blue-50/40 dark:bg-blue-950/10 text-[#4F8EF7]'
                        : 'border-border hover:border-muted-foreground/40 bg-transparent'
                    )}
                  >
                    <div className='space-y-0.5'>
                      <p className='font-semibold'>{label}</p>
                      <p className='text-[11px] text-muted-foreground line-clamp-1'>{desc}</p>
                    </div>
                    {isActive ? (
                      <div className='flex-shrink-0 h-4.5 w-4.5 rounded-full bg-[#4F8EF7] text-white flex items-center justify-center text-[10px]'>
                        ✓
                      </div>
                    ) : (
                      <div className='flex-shrink-0 h-4.5 w-4.5 rounded-full border border-muted-foreground/30 flex items-center justify-center text-[10px] text-transparent'>
                        +
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
