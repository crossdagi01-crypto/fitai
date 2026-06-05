import type { OnboardingData } from '../onboarding-wizard';
import { CustomIcons } from '@/components/custom-icons';
import { Target } from 'lucide-react';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

const GOALS = [
  {
    id: 'WEIGHT_LOSS',
    Icon: CustomIcons.StreakFlame,
    title: 'Lose Weight',
    desc: 'Burn fat, feel lighter and more energetic'
  },
  {
    id: 'MUSCLE_GAIN',
    Icon: CustomIcons.Strength,
    title: 'Build Muscle',
    desc: 'Gain lean mass and strength'
  },
  {
    id: 'WEIGHT_GAIN',
    Icon: CustomIcons.Growth,
    title: 'Gain Weight',
    desc: 'Healthy weight gain for lean bulk'
  },
  {
    id: 'HEALTHY',
    Icon: CustomIcons.Nutrition,
    title: 'Stay Healthy',
    desc: 'Maintain weight and improve overall wellness'
  }
] as const;

export function StepGoal({ data, onUpdate }: StepProps) {
  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          What's your main goal? <Target className='h-6 w-6 text-red-500' />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          This shapes your entire nutrition and training plan.
        </p>
      </div>

      <div className='space-y-3'>
        {GOALS.map((goal) => (
          <button
            key={goal.id}
            type='button'
            onClick={() => onUpdate({ goal: goal.id })}
            className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition-all ${
              data.goal === goal.id
                ? 'border-[#4F8EF7] bg-blue-50 dark:bg-blue-950/20'
                : 'border-border hover:border-muted-foreground'
            }`}
          >
            <span>
              <goal.Icon size={32} />
            </span>
            <div>
              <div className='font-semibold'>{goal.title}</div>
              <div className='text-muted-foreground text-sm'>{goal.desc}</div>
            </div>
            {data.goal === goal.id && (
              <div className='ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-[#4F8EF7] text-white text-xs'>
                ✓
              </div>
            )}
          </button>
        ))}
      </div>

      {(data.goal === 'WEIGHT_LOSS' ||
        data.goal === 'WEIGHT_GAIN' ||
        data.goal === 'MUSCLE_GAIN') && (
        <div className='space-y-2'>
          <label htmlFor='target-weight-kg' className='text-sm font-medium'>
            Target weight (kg) — optional
          </label>
          <input
            id='target-weight-kg'
            type='number'
            min={30}
            max={300}
            placeholder={`Current: ${data.weightKg}kg`}
            value={data.targetWeightKg ?? ''}
            onChange={(e) =>
              onUpdate({ targetWeightKg: e.target.value ? Number(e.target.value) : null })
            }
            className='border-input bg-background w-full rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
          />
        </div>
      )}
    </div>
  );
}
