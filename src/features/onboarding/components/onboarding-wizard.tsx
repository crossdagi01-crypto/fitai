'use client';

import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { Progress } from '@/components/ui/progress';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { StepAccount } from './steps/step-account';
import { StepActivity } from './steps/step-activity';
import { StepDiet } from './steps/step-diet';
import { StepGoal } from './steps/step-goal';
import { StepMetrics } from './steps/step-metrics';
import { StepMuscles } from './steps/step-muscles';
import { StepPreview } from './steps/step-preview';
import { StepSchedule } from './steps/step-schedule';

export interface OnboardingData {
  // Step 1 — Account
  name: string;

  // Step 2 — Body Metrics
  age: number;
  sex: 'MALE' | 'FEMALE';
  heightCm: number;
  weightKg: number;
  bodyFatPct: number | null;

  // Step 3 — Goal
  goal: 'HEALTHY' | 'MUSCLE_GAIN' | 'WEIGHT_LOSS' | 'WEIGHT_GAIN';
  targetWeightKg: number | null;

  // Step 4 — Target Muscles
  targetMuscles: string[];

  // Step 5 — Activity Level
  activityLevel: 'SEDENTARY' | 'LIGHTLY_ACTIVE' | 'MODERATELY_ACTIVE' | 'VERY_ACTIVE' | 'ATHLETE';
  experience: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  injuries: string;

  // Step 6 — Diet
  restrictions: string[];
  allergies: string[];
  cuisines: string[];
  mealCount: number;
  cookTime: string;

  // Step 7 — Schedule
  trainingDaysPerWeek: number;
  preferredWorkoutTime: string;
  workoutLocation: 'GYM' | 'HOME' | 'OUTDOOR' | 'MIXED';
  equipment: string[];
}

const INITIAL_DATA: OnboardingData = {
  name: '',
  age: 25,
  sex: 'MALE',
  heightCm: 175,
  weightKg: 75,
  bodyFatPct: null,
  goal: 'HEALTHY',
  targetWeightKg: null,
  targetMuscles: [],
  activityLevel: 'MODERATELY_ACTIVE',
  experience: 'BEGINNER',
  injuries: '',
  restrictions: [],
  allergies: [],
  cuisines: [],
  mealCount: 3,
  cookTime: '30-60min',
  trainingDaysPerWeek: 3,
  preferredWorkoutTime: 'morning',
  workoutLocation: 'GYM',
  equipment: []
};

const STEPS = [
  { id: 'account', label: 'Account', component: StepAccount },
  { id: 'metrics', label: 'Body', component: StepMetrics },
  { id: 'goal', label: 'Goal', component: StepGoal },
  { id: 'muscles', label: 'Target Muscles', component: StepMuscles },
  { id: 'activity', label: 'Activity', component: StepActivity },
  { id: 'diet', label: 'Diet', component: StepDiet },
  { id: 'schedule', label: 'Schedule', component: StepSchedule },
  { id: 'preview', label: 'Preview', component: StepPreview }
];

const LOADING_MESSAGES = [
  'Analyzing your body composition...',
  'Calculating metabolic TDEE threshold...',
  'Optimizing protein-to-carbohydrate ratios...',
  'Sarah is reviewing your fitness profile...',
  'Generating progressive overload splits...',
  'Preparing your personalized meal schedule...',
  'Finalizing your 4-week training program...'
];

export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<OnboardingData>(INITIAL_DATA);
  const [submitting, setSubmitting] = useState(false);
  const [direction, setDirection] = useState(1);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Load saved state on mount (Save/Resume)
  useEffect(() => {
    setMounted(true);
    if (typeof window !== 'undefined') {
      const savedData = localStorage.getItem('onboarding_data');
      const savedStep = localStorage.getItem('onboarding_step');
      if (savedData) {
        try {
          const parsed = JSON.parse(savedData);
          if (parsed && typeof parsed === 'object') {
            setData((prev) => ({ ...prev, ...parsed }));
          }
        } catch (e) {
          console.error('Failed to parse onboarding data', e);
        }
      }
      if (savedStep) {
        const parsedStep = parseInt(savedStep, 10);
        if (!isNaN(parsedStep) && parsedStep >= 0 && parsedStep < STEPS.length) {
          setStep(parsedStep);
        }
      }
    }
  }, []);

  const CurrentStep = STEPS[step].component;
  const progress = ((step + 1) / STEPS.length) * 100;
  const isLastStep = step === STEPS.length - 1;

  const updateData = (partial: Partial<OnboardingData>) => {
    setData((prev) => {
      const next = { ...prev, ...partial };
      if (typeof window !== 'undefined') {
        localStorage.setItem('onboarding_data', JSON.stringify(next));
      }
      return next;
    });
  };

  const validateStep = (s: number): boolean => {
    setError(null);
    switch (s) {
      case 0: // Account
        if (!data.name.trim()) {
          setError('First name is required.');
          return false;
        }
        break;
      case 1: // Metrics
        if (!data.age || data.age < 12 || data.age > 100) {
          setError('Please enter a valid age between 12 and 100.');
          return false;
        }
        if (!data.heightCm || data.heightCm < 100 || data.heightCm > 250) {
          setError('Please enter a valid height between 100 and 250 cm.');
          return false;
        }
        if (!data.weightKg || data.weightKg < 30 || data.weightKg > 300) {
          setError('Please enter a valid weight between 30 and 300 kg.');
          return false;
        }
        break;
      case 2: // Goal
        if (!data.goal) {
          setError('Please select a goal.');
          return false;
        }
        break;
      case 5: // Diet
        if (!data.mealCount || data.mealCount < 1 || data.mealCount > 8) {
          setError('Please select a valid meal count between 1 and 8.');
          return false;
        }
        break;
      case 6: // Schedule
        if (
          !data.trainingDaysPerWeek ||
          data.trainingDaysPerWeek < 1 ||
          data.trainingDaysPerWeek > 7
        ) {
          setError('Please select between 1 and 7 training days.');
          return false;
        }
        break;
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step < STEPS.length - 1) {
      setDirection(1);
      const nextStep = step + 1;
      setStep(nextStep);
      if (typeof window !== 'undefined') {
        localStorage.setItem('onboarding_step', String(nextStep));
      }
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setDirection(-1);
      const prevStep = step - 1;
      setStep(prevStep);
      setError(null);
      if (typeof window !== 'undefined') {
        localStorage.setItem('onboarding_step', String(prevStep));
      }
    }
  };

  const handleComplete = async () => {
    if (!validateStep(step)) return;
    setSubmitting(true);
    setLoadingStep(0);

    // Start cycling loading messages
    const interval = setInterval(() => {
      setLoadingStep((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 900);

    try {
      // 1. First complete onboarding and save the profile
      const res = await fetch('/api/onboarding/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to save onboarding data');
      }

      // 2. Generate meal plan and training program in parallel during the loading screen
      await Promise.all([
        fetch('/api/meals/generate', { method: 'POST' }),
        fetch('/api/training/generate', { method: 'POST' }),
        new Promise((resolve) => setTimeout(resolve, 3500))
      ]);

      clearInterval(interval);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('onboarding_data');
        localStorage.removeItem('onboarding_step');
      }
      router.push('/dashboard/overview');
    } catch (err: any) {
      clearInterval(interval);
      console.error('Onboarding error:', err);
      setSubmitting(false);
      setLoadingStep(0);
      setError(
        err instanceof Error
          ? err.message
          : 'An error occurred during onboarding. Please try again.'
      );
    }
  };

  // Premium loading overlay
  if (submitting) {
    return (
      <div className='fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050508] overflow-hidden select-none'>
        {/* Deep ambient glowing background blur */}
        <div className='absolute h-[400px] w-[400px] rounded-full bg-gradient-to-br from-indigo-500/10 to-purple-500/10 blur-[100px] pointer-events-none' />
        <div className='absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.04)_0%,transparent_60%)] pointer-events-none' />

        {/* Minimalist circular progress graphic */}
        <div className='relative mb-10 flex items-center justify-center'>
          {/* Animated glow aura */}
          <div className='absolute h-24 w-24 rounded-full bg-indigo-500/5 blur-xl animate-pulse' />

          <svg className='w-24 h-24 transform -rotate-90' viewBox='0 0 100 100'>
            {/* Background track line */}
            <circle
              cx='50'
              cy='50'
              r='40'
              className='stroke-white/[0.03]'
              strokeWidth='2'
              fill='transparent'
            />
            {/* Glowing active loading stroke */}
            <motion.circle
              cx='50'
              cy='50'
              r='40'
              stroke='url(#loader-gradient)'
              strokeWidth='2.5'
              fill='transparent'
              strokeDasharray='251.2'
              initial={{ strokeDashoffset: 251.2 }}
              animate={{
                strokeDashoffset: [251.2, 50, 251.2],
                rotate: [0, 360]
              }}
              transition={{
                duration: 2.8,
                ease: 'easeInOut',
                repeat: Infinity
              }}
              style={{ transformOrigin: 'center' }}
              className='drop-shadow-[0_0_8px_rgba(99,102,241,0.4)]'
            />
            <defs>
              <linearGradient id='loader-gradient' x1='0%' y1='0%' x2='100%' y2='100%'>
                <stop offset='0%' stopColor='#6366f1' />
                <stop offset='100%' stopColor='#a855f7' />
              </linearGradient>
            </defs>
          </svg>

          {/* Minimal pulsing center dot */}
          <div className='absolute h-2 w-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 shadow-[0_0_12px_rgba(99,102,241,0.8)] animate-ping' />
          <div className='absolute h-2 w-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]' />
        </div>

        {/* Minimal Coach Tag */}
        <div className='mb-6 flex items-center gap-2 px-3 py-1 rounded-full border border-white/[0.04] bg-white/[0.01] backdrop-blur-md shadow-sm'>
          <span className='relative flex h-1.5 w-1.5'>
            <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
            <span className='relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500'></span>
          </span>
          <span className='text-[10px] font-black text-indigo-400/90 uppercase tracking-[0.2em] font-sans'>
            Coach Sarah Mitchell is active
          </span>
        </div>

        {/* Smooth transitioning loader messages */}
        <div className='text-center max-w-sm px-6 h-16 flex flex-col justify-center items-center'>
          <AnimatePresence mode='wait'>
            <motion.div
              key={loadingStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className='space-y-1'
            >
              <h3 className='text-base font-medium tracking-tight text-white/90'>
                {LOADING_MESSAGES[loadingStep]}
              </h3>
              <p className='text-xs text-white/40 tracking-normal'>
                Personalizing your profile calculations...
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Ultra-slim seamless linear loading bar */}
        <div className='mt-10 w-48 h-[2px] bg-white/[0.04] rounded-full overflow-hidden relative'>
          <motion.div
            className='h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full'
            initial={{ width: '0%' }}
            animate={{ width: `${((loadingStep + 1) / LOADING_MESSAGES.length) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-background to-muted/30 p-4'>
      {/* Header */}
      <div className='mb-8 flex items-center gap-3'>
        <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-white'>
          <CustomIcons.Strength size={24} />
        </div>
        <span className='text-xl font-bold'>FitLife AI</span>
      </div>

      {/* Progress */}
      <div className='mb-6 w-full max-w-lg'>
        <div className='mb-3 flex justify-between text-sm'>
          <span className='text-muted-foreground'>
            Step {step + 1} of {STEPS.length}
          </span>
          <span className='font-medium'>{STEPS[step].label}</span>
        </div>
        <Progress value={progress} className='h-2' />
        {/* Step pills */}
        <div className='mt-3 flex justify-between'>
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                // Allow navigating back or forward only if validated
                if (i < step) {
                  setStep(i);
                  setError(null);
                } else if (i > step && validateStep(step)) {
                  // Only allow jumping forward one step at a time with validation
                  if (i === step + 1) {
                    setStep(i);
                    setError(null);
                  }
                }
              }}
              className={`flex h-2 w-2 rounded-full transition-colors cursor-pointer ${
                i <= step ? 'bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]' : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className='w-full max-w-lg min-h-[350px]'>
        {mounted ? (
          <AnimatePresence mode='wait' custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <div className='rounded-2xl border bg-card p-6 shadow-sm relative'>
                <CurrentStep data={data} onUpdate={updateData} />

                {/* Field validation error feedback */}
                {error && (
                  <div className='mt-4 p-3 rounded-lg bg-destructive/10 text-destructive text-xs font-semibold flex items-center gap-2 animate-shake'>
                    <span>⚠️</span> {error}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className='rounded-2xl border bg-card p-6 shadow-sm min-h-[350px] flex items-center justify-center'>
            <div className='animate-pulse text-muted-foreground text-sm font-medium'>
              Loading your profile setup...
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className='mt-6 flex w-full max-w-lg items-center justify-between'>
        <Button variant='ghost' onClick={handleBack} disabled={step === 0} className='gap-2'>
          ← Back
        </Button>

        {isLastStep ? (
          <Button
            onClick={handleComplete}
            disabled={submitting}
            className='gap-2 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] px-8 text-white'
          >
            {submitting ? 'Setting up your plan...' : 'Start my journey'}
          </Button>
        ) : (
          <Button
            onClick={handleNext}
            className='gap-2 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] px-8 text-white'
          >
            Continue →
          </Button>
        )}
      </div>
    </div>
  );
}
