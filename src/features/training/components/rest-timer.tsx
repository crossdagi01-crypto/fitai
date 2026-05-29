'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Play, Pause } from 'lucide-react';

interface Props {
  duration: number; // seconds
  onComplete: () => void;
  onSkip: () => void;
}

function playRestChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const playNote = (time: number, freq: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.15, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + duration);
    };
    const now = ctx.currentTime;
    playNote(now, 587.33, 0.12); // D5 chime
    playNote(now + 0.15, 880.0, 0.25); // A5 chime
  } catch (err) {
    console.warn('Audio feedback failed to play:', err);
  }
}

export function RestTimer({ duration, onComplete, onSkip }: Props) {
  const [remaining, setRemaining] = useState(duration);
  const [isPaused, setIsPaused] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    setRemaining(duration);
  }, [duration]);

  useEffect(() => {
    if (!isPaused) {
      intervalRef.current = setInterval(() => {
        setRemaining((r) => {
          if (r <= 1) {
            clearInterval(intervalRef.current);
            playRestChime();
            onComplete();
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused]);

  const progress = remaining / duration;
  const circumference = 2 * Math.PI * 60;
  const strokeDashoffset = circumference * (1 - progress);

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `${s}s`;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className='fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm'
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 200 }}
        className='flex flex-col items-center gap-8 px-8'
      >
        <div>
          <h2 className='text-center text-2xl font-bold'>Rest Time</h2>
          <p className='text-center text-sm text-muted-foreground mt-1'>
            {isPaused ? 'Paused — tap to resume' : 'Get ready for the next set'}
          </p>
        </div>

        {/* Circular countdown */}
        <div className='relative flex h-40 w-40 items-center justify-center'>
          <svg className='absolute inset-0 h-full w-full -rotate-90' viewBox='0 0 144 144'>
            {/* Background track */}
            <circle
              cx='72'
              cy='72'
              r='60'
              fill='none'
              stroke='currentColor'
              strokeWidth='8'
              className='text-muted'
            />
            {/* Progress arc */}
            <motion.circle
              cx='72'
              cy='72'
              r='60'
              fill='none'
              stroke='url(#restGradient)'
              strokeWidth='8'
              strokeLinecap='round'
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              transition={{ duration: 1, ease: 'linear' }}
            />
            <defs>
              <linearGradient id='restGradient' x1='0%' y1='0%' x2='100%' y2='0%'>
                <stop offset='0%' stopColor='#4F8EF7' />
                <stop offset='100%' stopColor='#7B5EA7' />
              </linearGradient>
            </defs>
          </svg>

          {/* Time display */}
          <div className='text-center'>
            <AnimatePresence mode='popLayout'>
              <motion.div
                key={remaining}
                initial={{ opacity: 0, scale: 1.3 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className={`text-4xl font-bold tabular-nums ${
                  remaining <= 5 ? 'text-red-500' : ''
                }`}
              >
                {formatTime(remaining)}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* +/- controls */}
        <div className='flex items-center gap-4'>
          <button
            onClick={() => setRemaining((r) => Math.max(5, r - 15))}
            className='flex h-10 w-10 items-center justify-center rounded-full border text-sm font-medium'
          >
            -15
          </button>
          <Button variant='outline' className='w-28' onClick={() => setIsPaused((p) => !p)}>
            {isPaused ? (
              <>
                <Play className='mr-2 h-4 w-4 inline' /> Resume
              </>
            ) : (
              <>
                <Pause className='mr-2 h-4 w-4 inline' /> Pause
              </>
            )}
          </Button>
          <button
            onClick={() => setRemaining((r) => r + 15)}
            className='flex h-10 w-10 items-center justify-center rounded-full border text-sm font-medium'
          >
            +15
          </button>
        </div>

        <Button
          className='w-full max-w-xs bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
          onClick={onSkip}
        >
          Skip Rest →
        </Button>
      </motion.div>
    </motion.div>
  );
}
