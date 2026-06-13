import { calculateBMI, getBMICategory } from '@/lib/utils/tdee';
import type { OnboardingData } from '../onboarding-wizard';
import { CustomIcons } from '@/components/custom-icons';
import { Ruler } from 'lucide-react';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

export function StepMetrics({ data, onUpdate }: StepProps) {
  const bmi = data.heightCm && data.weightKg ? calculateBMI(data.weightKg, data.heightCm) : null;
  const bmiCategory = bmi ? getBMICategory(bmi) : null;

  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          Body Metrics <Ruler className='h-6 w-6' />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          Used to calculate your TDEE and personalize your nutrition plan.
        </p>
      </div>

      {/* Sex */}
      <div className='space-y-2'>
        <span className='text-sm font-medium block'>Biological sex</span>
        <div className='grid grid-cols-2 gap-3' role='group' aria-label='Biological sex'>
          {(['MALE', 'FEMALE'] as const).map((s) => (
            <button
              key={s}
              type='button'
              onClick={() => onUpdate({ sex: s })}
              aria-label={`Select ${s.toLowerCase()}`}
              className={`rounded-xl border-2 p-4 text-left transition-all ${
                data.sex === s
                  ? 'border-[#4F8EF7] bg-blue-50 dark:bg-blue-950/20'
                  : 'border-border hover:border-muted-foreground'
              }`}
            >
              <div className='flex justify-center'>
                <CustomIcons.Person size={24} />
              </div>
              <div className='mt-1 text-sm font-medium capitalize'>{s.toLowerCase()}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Age */}
      <div className='space-y-2'>
        <label htmlFor='onboarding-age' className='text-sm font-medium'>
          Age
        </label>
        <div className='flex items-center gap-4'>
          <input
            id='onboarding-age'
            type='range'
            min={16}
            max={80}
            aria-label='Age'
            value={data.age}
            onChange={(e) => onUpdate({ age: Number(e.target.value) })}
            className='flex-1 accent-[#4F8EF7]'
          />
          <span className='w-16 rounded-lg border px-3 py-2 text-center text-sm font-bold'>
            {data.age}
          </span>
        </div>
      </div>

      {/* Height & Weight */}
      <div className='grid grid-cols-2 gap-4'>
        <div className='space-y-2'>
          <label htmlFor='onboarding-height' className='text-sm font-medium'>
            Height (cm)
          </label>
          <input
            id='onboarding-height'
            type='number'
            min={140}
            max={220}
            aria-label='Height in centimeters'
            value={data.heightCm}
            onChange={(e) => onUpdate({ heightCm: Number(e.target.value) })}
            className='border-input bg-background w-full rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
          />
        </div>
        <div className='space-y-2'>
          <label htmlFor='onboarding-weight' className='text-sm font-medium'>
            Weight (kg)
          </label>
          <input
            id='onboarding-weight'
            type='number'
            min={30}
            max={300}
            aria-label='Weight in kilograms'
            value={data.weightKg}
            onChange={(e) => onUpdate({ weightKg: Number(e.target.value) })}
            className='border-input bg-background w-full rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
          />
        </div>
      </div>

      {/* BMI preview */}
      {bmi && (
        <div className='rounded-xl bg-muted/50 p-4'>
          <div className='flex items-center justify-between'>
            <span className='text-sm text-muted-foreground'>BMI</span>
            <span className='font-bold'>
              {bmi}{' '}
              <span className='text-sm font-normal text-muted-foreground'>— {bmiCategory}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
