import type { OnboardingData } from '../onboarding-wizard';
import { CustomIcons } from '@/components/custom-icons';

interface StepProps {
  data: OnboardingData;
  onUpdate: (partial: Partial<OnboardingData>) => void;
}

const RESTRICTIONS = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Halal',
  'Kosher',
  'Paleo',
  'Keto'
];
const ALLERGIES = ['Nuts', 'Shellfish', 'Gluten', 'Dairy', 'Eggs', 'Soy', 'Fish'];
const CUISINES = [
  'Mediterranean',
  'Ethiopian',
  'Asian',
  'Mexican',
  'American',
  'Indian',
  'Middle Eastern',
  'Italian'
];
const COOK_TIMES = [
  { id: '<15min', label: '< 15 min', desc: 'Quick & easy' },
  { id: '15-30min', label: '15-30 min', desc: 'Standard' },
  { id: '30-60min', label: '30-60 min', desc: 'More variety' },
  { id: 'any', label: 'Any', desc: 'No preference' }
];

function ToggleChip({
  label,
  selected,
  onToggle
}: {
  label: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type='button'
      onClick={onToggle}
      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
        selected
          ? 'border-[#4F8EF7] bg-[#4F8EF7] text-white'
          : 'border-border hover:border-muted-foreground'
      }`}
    >
      {label}
    </button>
  );
}

function toggleArray(arr: string[], item: string): string[] {
  return arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
}

export function StepDiet({ data, onUpdate }: StepProps) {
  return (
    <div className='space-y-6'>
      <div>
        <h2 className='text-2xl font-bold flex items-center gap-2'>
          Diet Preferences <CustomIcons.Nutrition size={28} />
        </h2>
        <p className='text-muted-foreground mt-1 text-sm'>
          We'll make sure every meal matches your needs.
        </p>
      </div>

      <div className='space-y-3'>
        <label htmlFor='dietary-restrictions-group' className='text-sm font-medium'>
          Dietary restrictions
        </label>
        <div
          id='dietary-restrictions-group'
          role='group'
          aria-label='Dietary restrictions'
          className='flex flex-wrap gap-2'
        >
          {RESTRICTIONS.map((r) => (
            <ToggleChip
              key={r}
              label={r}
              selected={data.restrictions.includes(r)}
              onToggle={() => onUpdate({ restrictions: toggleArray(data.restrictions, r) })}
            />
          ))}
        </div>
      </div>

      <div className='space-y-3'>
        <label htmlFor='allergies-group' className='text-sm font-medium'>
          Allergies
        </label>
        <div
          id='allergies-group'
          role='group'
          aria-label='Allergies'
          className='flex flex-wrap gap-2'
        >
          {ALLERGIES.map((a) => (
            <ToggleChip
              key={a}
              label={a}
              selected={data.allergies.includes(a)}
              onToggle={() => onUpdate({ allergies: toggleArray(data.allergies, a) })}
            />
          ))}
        </div>
      </div>

      <div className='space-y-3'>
        <label htmlFor='cuisines-group' className='text-sm font-medium'>
          Preferred cuisines <span className='text-muted-foreground'>(pick any)</span>
        </label>
        <div
          id='cuisines-group'
          role='group'
          aria-label='Preferred cuisines'
          className='flex flex-wrap gap-2'
        >
          {CUISINES.map((c) => (
            <ToggleChip
              key={c}
              label={c}
              selected={data.cuisines.includes(c)}
              onToggle={() => onUpdate({ cuisines: toggleArray(data.cuisines, c) })}
            />
          ))}
        </div>
      </div>

      <div className='grid grid-cols-2 gap-4'>
        <div className='space-y-2'>
          <label htmlFor='meal-count-value' className='text-sm font-medium'>
            Meals per day
          </label>
          <div className='flex items-center gap-3'>
            <button
              type='button'
              onClick={() => onUpdate({ mealCount: Math.max(2, data.mealCount - 1) })}
              className='border-border flex h-9 w-9 items-center justify-center rounded-lg border text-lg'
            >
              -
            </button>
            <span className='w-8 text-center font-bold'>{data.mealCount}</span>
            <button
              type='button'
              onClick={() => onUpdate({ mealCount: Math.min(6, data.mealCount + 1) })}
              className='border-border flex h-9 w-9 items-center justify-center rounded-lg border text-lg'
            >
              +
            </button>
          </div>
        </div>

        <div className='space-y-2'>
          <label htmlFor='cook-time-select' className='text-sm font-medium'>
            Cook time preference
          </label>
          <select
            id='cook-time-select'
            value={data.cookTime}
            onChange={(e) => onUpdate({ cookTime: e.target.value })}
            className='border-input bg-background w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#4F8EF7]'
          >
            {COOK_TIMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label} — {t.desc}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
