import type { OnboardingData } from '../onboarding-wizard';
import { Sunrise, Sun, Moon, Home, TreePine, Shuffle, CalendarDays } from 'lucide-react';
import { CustomIcons } from '@/components/custom-icons';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

const WORKOUT_TIMES = [
  { id: 'morning', Icon: Sunrise, label: 'Morning', desc: '5am - 12pm' },
  { id: 'afternoon', Icon: Sun, label: 'Afternoon', desc: '12pm - 5pm' },
  { id: 'evening', Icon: Moon, label: 'Evening', desc: '5pm - 10pm' }
];

const LOCATIONS = [
  { id: 'GYM', Icon: CustomIcons.Strength, label: 'Gym' },
  { id: 'HOME', Icon: Home, label: 'Home' },
  { id: 'OUTDOOR', Icon: TreePine, label: 'Outdoor' },
  { id: 'MIXED', Icon: Shuffle, label: 'Mixed' }
] as const;

const EQUIPMENT = [
  'Barbell',
  'Dumbbells',
  'Resistance Bands',
  'Pull-up Bar',
  'Kettlebell',
  'Cables',
  'Machines',
  'No Equipment'
];

function toggleArray(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

export function StepSchedule({ data, onUpdate }: StepProps) {
  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          Training Schedule <CalendarDays className='h-6 w-6' />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          We'll build a training program that fits your lifestyle.
        </p>
      </div>

      <div className='space-y-3'>
        <label htmlFor='training-days-slider' className='text-sm font-medium'>
          Training days per week:{' '}
          <span className='text-[#4F8EF7] font-bold'>{data.trainingDaysPerWeek} days</span>
        </label>
        <input
          id='training-days-slider'
          type='range'
          min={1}
          max={7}
          step={1}
          aria-label='Training days per week'
          value={data.trainingDaysPerWeek}
          onChange={(e) => onUpdate({ trainingDaysPerWeek: Number(e.target.value) })}
          className='w-full accent-[#4F8EF7]'
        />
        <div className='flex justify-between text-xs text-muted-foreground'>
          <span>1 day</span>
          <span>4 days (recommended)</span>
          <span>7 days</span>
        </div>
      </div>

      <div className='space-y-2'>
        <label htmlFor='workout-time-group' className='text-sm font-medium'>
          Preferred workout time
        </label>
        <div
          id='workout-time-group'
          role='group'
          aria-label='Preferred workout time'
          className='grid grid-cols-3 gap-2'
        >
          {WORKOUT_TIMES.map((t) => (
            <button
              key={t.id}
              type='button'
              onClick={() => onUpdate({ preferredWorkoutTime: t.id })}
              className={`rounded-xl border-2 p-3 text-center transition-all ${
                data.preferredWorkoutTime === t.id
                  ? 'border-[#4F8EF7] bg-blue-50 dark:bg-blue-950/20'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              <div className='flex justify-center mb-1'>
                <t.Icon size={24} />
              </div>
              <div className='text-xs font-semibold mt-1'>{t.label}</div>
              <div className='text-muted-foreground text-xs'>{t.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className='space-y-2'>
        <label htmlFor='workout-location-group' className='text-sm font-medium'>
          Workout location
        </label>
        <div
          id='workout-location-group'
          role='group'
          aria-label='Workout location'
          className='grid grid-cols-4 gap-2'
        >
          {LOCATIONS.map((loc) => (
            <button
              key={loc.id}
              type='button'
              onClick={() => onUpdate({ workoutLocation: loc.id })}
              className={`rounded-xl border-2 p-3 text-center transition-all ${
                data.workoutLocation === loc.id
                  ? 'border-[#4F8EF7] bg-blue-50 dark:bg-blue-950/20'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              <div className='flex justify-center mb-1'>
                <loc.Icon size={24} />
              </div>
              <div className='text-xs font-semibold mt-1'>{loc.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className='space-y-3'>
        <label htmlFor='equipment-group' className='text-sm font-medium'>
          Available equipment
        </label>
        <div
          id='equipment-group'
          role='group'
          aria-label='Available equipment'
          className='flex flex-wrap gap-2'
        >
          {EQUIPMENT.map((eq) => (
            <button
              key={eq}
              type='button'
              onClick={() => onUpdate({ equipment: toggleArray(data.equipment || [], eq) })}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                (data.equipment || []).includes(eq)
                  ? 'border-[#4F8EF7] bg-[#4F8EF7] text-white'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              {eq}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
