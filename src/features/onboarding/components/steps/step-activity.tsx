import type { OnboardingData } from '../onboarding-wizard';
import { Armchair, Footprints, Activity as ActivityIcon, Zap, Award } from 'lucide-react';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

const ACTIVITY_LEVELS = [
  { id: 'SEDENTARY', Icon: Armchair, title: 'Sedentary', desc: 'Desk job, little to no exercise' },
  {
    id: 'LIGHTLY_ACTIVE',
    Icon: Footprints,
    title: 'Lightly Active',
    desc: 'Light exercise 1-3x per week'
  },
  {
    id: 'MODERATELY_ACTIVE',
    Icon: ActivityIcon,
    title: 'Moderately Active',
    desc: 'Moderate exercise 3-5x per week'
  },
  { id: 'VERY_ACTIVE', Icon: Zap, title: 'Very Active', desc: 'Hard exercise 6-7x per week' },
  {
    id: 'ATHLETE',
    Icon: Award,
    title: 'Athlete',
    desc: 'Very intense daily training or physical job'
  }
] as const;

const EXPERIENCE_LEVELS = [
  { id: 'BEGINNER', label: 'Beginner', desc: '<1 year training' },
  { id: 'INTERMEDIATE', label: 'Intermediate', desc: '1-3 years' },
  { id: 'ADVANCED', label: 'Advanced', desc: '3+ years' }
] as const;

export function StepActivity({ data, onUpdate }: StepProps) {
  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          Activity Level <ActivityIcon className='h-6 w-6' />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          Be honest — this directly affects your calorie targets.
        </p>
      </div>

      <div className='space-y-2'>
        {ACTIVITY_LEVELS.map((level) => (
          <button
            key={level.id}
            type='button'
            onClick={() => onUpdate({ activityLevel: level.id })}
            className={`flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-all ${
              data.activityLevel === level.id
                ? 'border-[#4F8EF7] bg-blue-50 dark:bg-blue-950/20'
                : 'border-border hover:border-muted-foreground'
            }`}
          >
            <span className='flex justify-center w-8'>
              <level.Icon className='h-6 w-6' />
            </span>
            <div>
              <div className='text-sm font-semibold'>{level.title}</div>
              <div className='text-muted-foreground text-xs'>{level.desc}</div>
            </div>
            {data.activityLevel === level.id && (
              <div className='ml-auto h-5 w-5 rounded-full bg-[#4F8EF7] text-center text-xs leading-5 text-white'>
                ✓
              </div>
            )}
          </button>
        ))}
      </div>

      <div className='space-y-2'>
        <label htmlFor='training-experience-group' className='text-sm font-medium'>
          Training experience
        </label>
        <div
          id='training-experience-group'
          role='group'
          aria-label='Training experience'
          className='grid grid-cols-3 gap-2'
        >
          {EXPERIENCE_LEVELS.map((exp) => (
            <button
              key={exp.id}
              type='button'
              onClick={() => onUpdate({ experience: exp.id })}
              className={`rounded-xl border-2 p-3 text-center transition-all ${
                data.experience === exp.id
                  ? 'border-[#4F8EF7] bg-blue-50 dark:bg-blue-950/20'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              <div className='text-sm font-semibold'>{exp.label}</div>
              <div className='text-muted-foreground text-xs'>{exp.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className='space-y-2'>
        <label htmlFor='onboarding-injuries' className='text-sm font-medium'>
          Injuries or limitations (optional)
        </label>
        <textarea
          id='onboarding-injuries'
          placeholder='e.g. Bad left knee, lower back pain...'
          aria-label='Injuries or limitations'
          value={data.injuries}
          onChange={(e) => onUpdate({ injuries: e.target.value })}
          rows={2}
          className='border-input bg-background w-full resize-none rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
        />
      </div>
    </div>
  );
}
