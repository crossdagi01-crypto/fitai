'use client';

import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { Progress } from '@/components/ui/progress';
import { AnimatePresence, motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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

  const CurrentStep = STEPS[step].component;
  const progress = ((step + 1) / STEPS.length) * 100;
  const isLastStep = step === STEPS.length - 1;

  const updateData = (partial: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...partial }));
  };

  const handleNext = () => {
    if (step < STEPS.length - 1) {
      setDirection(1);
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setDirection(-1);
      setStep((s) => s - 1);
    }
  };

  const handleComplete = async () => {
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

      if (!res.ok) throw new Error('Failed to save onboarding data');

      // 2. Generate meal plan and training program in parallel during the loading screen
      await Promise.all([
        fetch('/api/meals/generate', { method: 'POST' }),
        fetch('/api/training/generate', { method: 'POST' }),
        new Promise((resolve) => setTimeout(resolve, 3500))
      ]);

      clearInterval(interval);
      router.push('/dashboard/overview');
    } catch (error) {
      clearInterval(interval);
      console.error('Onboarding error:', error);
      setSubmitting(false);
      setLoadingStep(0);
    }
  };

  // Premium loading overlay
  if (submitting) {
    return (
      <div className='fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-background via-background/95 to-muted/40 backdrop-blur-sm'>
        {/* Animated gradient orb */}
        <div className='relative mb-8'>
          <div className='h-28 w-28 rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] opacity-20 blur-2xl absolute inset-0 animate-pulse' />
          <div className='relative h-28 w-28 flex items-center justify-center'>
            {/* Outer spinning ring */}
            <div className='absolute inset-0 rounded-full border-2 border-transparent border-t-[#4F8EF7] border-r-[#7B5EA7] animate-spin' />
            {/* Inner slower ring */}
            <div
              className='absolute inset-3 rounded-full border border-transparent border-b-[#4F8EF7]/60 border-l-[#7B5EA7]/60'
              style={{ animation: 'spin 2.5s linear infinite reverse' }}
            />
            {/* Core icon */}
            <div className='h-14 w-14 rounded-2xl bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] flex items-center justify-center shadow-lg'>
              <CustomIcons.Strength size={32} className='text-white' />
            </div>
          </div>
        </div>

        {/* Coach avatar */}
        <div className='mb-4 flex items-center gap-2'>
          <div className='h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-sm text-white'>
            <CustomIcons.Coach size={20} />
          </div>
          <div>
            <p className='text-xs font-bold text-foreground'>Coach Sarah Mitchell</p>
            <div className='flex gap-0.5 mt-0.5'>
              <span
                className='h-1.5 w-1.5 rounded-full bg-[#4F8EF7] animate-bounce'
                style={{ animationDelay: '0ms' }}
              />
              <span
                className='h-1.5 w-1.5 rounded-full bg-[#4F8EF7] animate-bounce'
                style={{ animationDelay: '150ms' }}
              />
              <span
                className='h-1.5 w-1.5 rounded-full bg-[#4F8EF7] animate-bounce'
                style={{ animationDelay: '300ms' }}
              />
            </div>
          </div>
        </div>

        {/* Cycling message */}
        <div className='text-center max-w-xs px-4'>
          <p className='text-base font-bold text-foreground mb-1'>
            {LOADING_MESSAGES[loadingStep]}
          </p>
          <p className='text-xs text-muted-foreground'>
            Personalizing your plan based on your profile...
          </p>
        </div>

        {/* Progress dots */}
        <div className='mt-8 flex gap-1.5'>
          {LOADING_MESSAGES.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === loadingStep
                  ? 'w-6 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]'
                  : i < loadingStep
                    ? 'w-1.5 bg-[#4F8EF7]/40'
                    : 'w-1.5 bg-muted'
              }`}
            />
          ))}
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
            <div
              key={s.id}
              className={`flex h-2 w-2 rounded-full transition-colors ${
                i <= step ? 'bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]' : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className='w-full max-w-lg'>
        <AnimatePresence mode='wait' custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -40 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div className='rounded-2xl border bg-card p-6 shadow-sm'>
              <CurrentStep data={data} onUpdate={updateData} />
            </div>
          </motion.div>
        </AnimatePresence>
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
