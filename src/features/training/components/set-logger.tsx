'use client';

import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { motion } from 'framer-motion';

interface Props {
  exerciseName: string;
  setNumber: number;
  totalSets: number;
  repsTarget: string;
  onSetComplete: (reps: number, weight: number | null, rpe: number | null) => void;
}

const RPE_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: 'Very Easy', color: 'text-green-500' },
  2: { label: 'Easy', color: 'text-green-400' },
  3: { label: 'Moderate', color: 'text-lime-500' },
  4: { label: 'Somewhat Hard', color: 'text-yellow-500' },
  5: { label: 'Hard', color: 'text-yellow-600' },
  6: { label: 'Hard+', color: 'text-orange-500' },
  7: { label: 'Very Hard', color: 'text-orange-600' },
  8: { label: 'Max Effort', color: 'text-red-500' },
  9: { label: 'Near Failure', color: 'text-red-600' },
  10: { label: 'Failure', color: 'text-red-700' }
};

export function SetLogger({
  exerciseName,
  setNumber,
  totalSets,
  repsTarget,
  onSetComplete
}: Props) {
  const defaultReps = parseInt(repsTarget.split('-')[0]) || 10;
  const [reps, setReps] = useState(defaultReps);
  const [weight, setWeight] = useState<number | null>(null);
  const [rpe, setRpe] = useState<number | null>(7);
  const [confirming, setConfirming] = useState(false);

  const isTimeBasedSet =
    repsTarget.toLowerCase().includes('sec') || repsTarget.toLowerCase().includes('min');

  function handleConfirm() {
    setConfirming(true);
    setTimeout(() => {
      onSetComplete(reps, weight, rpe);
      setConfirming(false);
      setReps(defaultReps);
    }, 300);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className='rounded-2xl border bg-card p-5 space-y-5'
    >
      <div className='flex items-center justify-between'>
        <h3 className='font-semibold'>
          Set {setNumber} <span className='text-muted-foreground font-normal'>of {totalSets}</span>
        </h3>
        <div className='flex gap-1'>
          {Array.from({ length: totalSets }, (_, i) => (
            <div
              key={i}
              className={`h-2 w-6 rounded-full transition-colors ${
                i < setNumber - 1
                  ? 'bg-[#4F8EF7]'
                  : i === setNumber - 1
                    ? 'bg-[#4F8EF7]/50'
                    : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Reps or Time */}
      {isTimeBasedSet ? (
        <div className='text-center'>
          <p className='text-muted-foreground text-sm'>Duration target</p>
          <p className='text-4xl font-bold'>{repsTarget}</p>
        </div>
      ) : (
        <div className='space-y-2'>
          <label className='text-sm font-medium'>Reps completed</label>
          <div className='flex items-center justify-center gap-6'>
            <button
              className='flex h-12 w-12 items-center justify-center rounded-full border-2 text-xl font-bold transition hover:border-[#4F8EF7]'
              onClick={() => setReps((r) => Math.max(0, r - 1))}
            >
              −
            </button>
            <span className='w-16 text-center text-4xl font-bold'>{reps}</span>
            <button
              className='flex h-12 w-12 items-center justify-center rounded-full border-2 text-xl font-bold transition hover:border-[#4F8EF7]'
              onClick={() => setReps((r) => r + 1)}
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Weight */}
      <div className='space-y-2'>
        <label className='text-sm font-medium'>Weight (kg) — leave blank for bodyweight</label>
        <div className='flex items-center gap-3'>
          <button
            className='flex h-10 w-10 items-center justify-center rounded-lg border text-lg'
            onClick={() => setWeight((w) => (w === null ? null : Math.max(0, (w ?? 0) - 2.5)))}
          >
            −
          </button>
          <input
            type='number'
            step='2.5'
            min='0'
            placeholder='BW'
            value={weight ?? ''}
            onChange={(e) => setWeight(e.target.value ? Number(e.target.value) : null)}
            className='flex-1 rounded-lg border bg-background px-4 py-2 text-center text-lg font-bold outline-none focus:ring-2 focus:ring-[#4F8EF7]'
          />
          <button
            className='flex h-10 w-10 items-center justify-center rounded-lg border text-lg'
            onClick={() => setWeight((w) => (w ?? 0) + 2.5)}
          >
            +
          </button>
        </div>
      </div>

      {/* RPE */}
      <div className='space-y-2'>
        <div className='flex items-center justify-between'>
          <label className='text-sm font-medium'>Effort (RPE)</label>
          {rpe && (
            <span className={`text-xs font-medium ${RPE_LABELS[rpe]?.color}`}>
              {rpe}/10 — {RPE_LABELS[rpe]?.label}
            </span>
          )}
        </div>
        <div className='grid grid-cols-10 gap-1'>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
            <button
              key={n}
              onClick={() => setRpe(n)}
              className={`h-8 rounded-lg text-xs font-bold transition-all ${
                rpe === n
                  ? 'bg-[#4F8EF7] text-white scale-110'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Submit */}
      <motion.div whileTap={{ scale: 0.97 }}>
        <Button
          className='w-full h-14 text-base font-semibold bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
          onClick={handleConfirm}
          disabled={confirming}
        >
          {confirming ? '✓ Logged!' : 'Complete Set'}
        </Button>
      </motion.div>
    </motion.div>
  );
}
