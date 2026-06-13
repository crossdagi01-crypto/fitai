import type { OnboardingData } from '../onboarding-wizard';
import { CustomIcons } from '@/components/custom-icons';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

export function StepAccount({ data, onUpdate }: StepProps) {
  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold'>Welcome!</h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          Let's start with your name so your coach can personalize your plan.
        </p>
      </div>
      <div className='space-y-2'>
        <label htmlFor='onboarding-name' className='text-sm font-medium'>
          Your first name
        </label>
        <input
          id='onboarding-name'
          type='text'
          placeholder='e.g. Alex'
          aria-label='Your first name'
          value={data.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className='border-input bg-background w-full rounded-lg border px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
        />
      </div>
      <div className='rounded-xl bg-blue-50 p-4 dark:bg-blue-950/20'>
        <p className='text-sm text-blue-700 dark:text-blue-300'>
          <CustomIcons.Lock size={16} className='inline mr-1' /> Your data is private and secure. We
          never share your information with third parties.
        </p>
      </div>
    </div>
  );
}
