import { calculateMacros, calculateTDEE } from '@/lib/utils/tdee';
import { COACHES, assignCoach } from '@/lib/ai/persona-engine';
import type { OnboardingData } from '../onboarding-wizard';
import { CustomIcons } from '@/components/custom-icons';
import { Sparkles, Activity } from 'lucide-react';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

export function StepPreview({ data }: StepProps) {
  const tdee = calculateTDEE(data.weightKg, data.heightCm, data.age, data.sex, data.activityLevel);

  const macros = calculateMacros(data.weightKg, data.bodyFatPct, data.goal, tdee);
  const coachId = assignCoach(data.goal);
  const coach = COACHES[coachId];

  const GOAL_LABELS: Record<string, string> = {
    WEIGHT_LOSS: 'Lose Weight',
    MUSCLE_GAIN: 'Build Muscle',
    WEIGHT_GAIN: 'Gain Weight',
    HEALTHY: 'Stay Healthy'
  };

  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          Your Plan Preview <Sparkles className='h-6 w-6 text-yellow-500' />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          Here's what we'll generate for {data.name || 'you'}.
        </p>
      </div>

      {/* TDEE & Macros */}
      <div className='rounded-xl bg-gradient-to-br from-[#4F8EF7]/10 to-[#7B5EA7]/10 p-5'>
        <div className='mb-4 flex items-center justify-between'>
          <div>
            <div className='text-sm text-muted-foreground'>Daily Calorie Target</div>
            <div className='text-3xl font-bold'>{macros.calories.toLocaleString()}</div>
            <div className='text-xs text-muted-foreground'>kcal/day · {GOAL_LABELS[data.goal]}</div>
          </div>
          <div className='text-4xl'>
            <CustomIcons.StreakFlame size={36} />
          </div>
        </div>
        <div className='grid grid-cols-3 gap-3'>
          {[
            { label: 'Protein', value: macros.protein, unit: 'g', color: 'text-blue-600' },
            { label: 'Carbs', value: macros.carbs, unit: 'g', color: 'text-amber-600' },
            { label: 'Fat', value: macros.fat, unit: 'g', color: 'text-rose-600' }
          ].map((m) => (
            <div key={m.label} className='rounded-lg bg-white/50 p-3 text-center dark:bg-black/20'>
              <div className={`text-xl font-bold ${m.color}`}>
                {m.value}
                {m.unit}
              </div>
              <div className='text-xs text-muted-foreground'>{m.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Assigned Coach */}
      <div className='flex items-center gap-4 rounded-xl border p-4'>
        <div className='flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-2xl text-white'>
          <CustomIcons.Coach size={32} />
        </div>
        <div>
          <div className='font-semibold'>Meet your coach: {coach.name}</div>
          <div className='text-sm text-muted-foreground'>{coach.title}</div>
          <div className='text-xs text-muted-foreground mt-0.5'>Specialty: {coach.specialty}</div>
        </div>
      </div>

      {/* What you'll get */}
      <div className='space-y-2'>
        <div className='text-sm font-medium'>What's being generated for you:</div>
        {[
          {
            Icon: CustomIcons.Nutrition,
            text: `7-day personalized meal plan (${macros.calories} kcal/day)`
          },
          {
            Icon: CustomIcons.Strength,
            text: `4-week training program (${data.trainingDaysPerWeek}x/week)`
          },
          {
            Icon: CustomIcons.Coach,
            text: `Personal review from Coach ${coach.name.split(' ')[0]}`
          },
          {
            Icon: Activity,
            text:
              data.targetMuscles?.length > 0
                ? `Hypertrophy prioritization for: ${data.targetMuscles.join(', ')}`
                : 'Full body hypertrophy prioritization'
          },
          { Icon: CustomIcons.Report, text: 'Progress tracking dashboard' }
        ].map((item) => (
          <div key={item.text} className='flex items-center gap-3 text-sm'>
            <span>
              <item.Icon size={18} className='text-muted-foreground' />
            </span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>

      <div className='rounded-xl bg-green-50 p-4 dark:bg-green-950/20'>
        <div className='text-sm text-green-700 dark:text-green-300'>
          <CustomIcons.SuccessBurst size={16} className='inline mr-1' /> Your AI coach will review
          your plan within 24 hours. Click <strong>"Start my journey"</strong> to begin!
        </div>
      </div>
    </div>
  );
}
