'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Sun,
  Apple,
  Utensils,
  Moon,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Flame,
  Leaf,
  Sparkles,
  Zap,
  PlayCircle,
  Loader2,
  Check,
  X,
  Info
} from 'lucide-react';

const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_NAMES_LONG = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

const CARB_TYPE: Record<
  number,
  { label: string; icon: typeof Zap; color: string; bg: string; tip: string }
> = {
  1: {
    label: 'High Carb',
    icon: Zap,
    color: 'text-info dark:text-info/90',
    bg: 'bg-info/10 border-info/20',
    tip: '+20% carbs, -15% fat'
  },
  2: {
    label: 'Low Carb',
    icon: Leaf,
    color: 'text-success dark:text-success/90',
    bg: 'bg-success/10 border-success/20',
    tip: '-20% carbs, +15% fat'
  },
  3: {
    label: 'High Carb',
    icon: Zap,
    color: 'text-info dark:text-info/90',
    bg: 'bg-info/10 border-info/20',
    tip: '+20% carbs, -15% fat'
  },
  4: {
    label: 'Low Carb',
    icon: Leaf,
    color: 'text-success dark:text-success/90',
    bg: 'bg-success/10 border-success/20',
    tip: '-20% carbs, +15% fat'
  },
  5: {
    label: 'High Carb',
    icon: Zap,
    color: 'text-info dark:text-info/90',
    bg: 'bg-info/10 border-info/20',
    tip: '+20% carbs, -15% fat'
  },
  6: {
    label: 'Low Carb',
    icon: Leaf,
    color: 'text-success dark:text-success/90',
    bg: 'bg-success/10 border-success/20',
    tip: '-20% carbs, +15% fat'
  },
  7: {
    label: 'Moderate',
    icon: Flame,
    color: 'text-warning dark:text-warning/90',
    bg: 'bg-warning/10 border-warning/20',
    tip: 'Standard macro targets'
  }
};

interface Food {
  foodName: string;
  amountG: number | null;
  calories: number | null;
  proteinG: number | null;
  carbsG?: number | null;
  fatG?: number | null;
}
interface Meal {
  id: string;
  mealName: string;
  mealNumber: number;
  scheduledAt: string | null;
  totalKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  foods: Food[];
}
interface DayPlan {
  dayNumber: number;
  meals: Meal[];
  totalKcal: number;
  proteinG: number;
}

interface SerializedPlan {
  id: string;
  weekNumber: number;
  weekPlan: DayPlan[];
  notes: string | null;
  totalKcal: number | null;
  proteinG: number | null;
}

interface Props {
  allPlans: SerializedPlan[];
  targetKcal: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  hasplan: boolean;
  generating: boolean;
}

function MacroRing({
  value,
  target,
  gradientId,
  gradientColors,
  label,
  unit = ''
}: {
  value: number;
  target: number;
  gradientId: string;
  gradientColors: [string, string];
  label: string;
  unit?: string;
}) {
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const r = 22;
  const c = 2 * Math.PI * r;
  const dash = c * pct;
  return (
    <div className='flex flex-col items-center gap-1.5'>
      <div className='relative w-14 h-14 flex items-center justify-center group'>
        <svg className='absolute inset-0 -rotate-90' width='56' height='56' viewBox='0 0 56 56'>
          <defs>
            <linearGradient id={gradientId} x1='0%' y1='0%' x2='100%' y2='100%'>
              <stop offset='0%' stopColor={gradientColors[0]} />
              <stop offset='100%' stopColor={gradientColors[1]} />
            </linearGradient>
            <filter id={`${gradientId}-glow`} x='-20%' y='-20%' width='140%' height='140%'>
              <feGaussianBlur stdDeviation='1.5' result='coloredBlur' />
              <feMerge>
                <feMergeNode in='coloredBlur' />
                <feMergeNode in='SourceGraphic' />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx='28'
            cy='28'
            r={r}
            fill='none'
            stroke='currentColor'
            strokeWidth='4.5'
            className='text-muted/15 dark:text-muted/20'
          />
          <circle
            cx='28'
            cy='28'
            r={r}
            fill='none'
            stroke={`url(#${gradientId})`}
            strokeWidth='4.5'
            strokeDasharray={`${dash} ${c}`}
            strokeLinecap='round'
            filter={`url(#${gradientId}-glow)`}
            className='transition-all duration-500'
          />
        </svg>
        <span className='text-[11px] font-black tabular-nums text-foreground group-hover:scale-105 transition-transform duration-200'>
          {Math.round(value)}
          {unit}
        </span>
      </div>
      <span className='text-[10px] text-muted-foreground font-black tracking-wide uppercase'>
        {label}
      </span>
    </div>
  );
}

const MEAL_TIMES: Record<number, { label: string; icon: any }> = {
  1: { label: 'Breakfast', icon: Sun },
  2: { label: 'AM Snack', icon: Apple },
  3: { label: 'Lunch', icon: Utensils },
  4: { label: 'PM Snack', icon: Apple },
  5: { label: 'Dinner', icon: Moon }
};

function MealCard({
  meal,
  onSwap,
  isSwapping,
  onPlayVideo
}: {
  meal: Meal;
  onSwap: (id: string) => void;
  isSwapping: boolean;
  onPlayVideo: (name: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const config = MEAL_TIMES[meal.mealNumber] || {
    label: `Meal ${meal.mealNumber}`,
    icon: Utensils
  };
  const MealIcon = config.icon;

  return (
    <motion.div
      layout
      whileTap={{ scale: 0.99 }}
      className='rounded-2xl border border-border/40 bg-card/65 hover:border-primary/35 shadow-xs hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 backdrop-blur-sm overflow-hidden'
    >
      <button
        className='w-full text-left p-4 focus-visible:outline-none'
        onClick={() => setExpanded((e) => !e)}
      >
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0 flex-1'>
            <div className='flex items-center gap-2 mb-1.5'>
              <div className='flex items-center gap-1 text-[11px] text-muted-foreground font-medium'>
                <MealIcon size={12} className='text-primary/70' />
                <span>{config.label}</span>
              </div>
              {meal.scheduledAt && (
                <span className='text-[10px] text-muted-foreground/60'>· {meal.scheduledAt}</span>
              )}
            </div>
            <p className='font-semibold text-sm leading-tight text-foreground'>
              {meal.foods?.[0]?.foodName || meal.mealName}
            </p>
          </div>
          <div className='flex items-center gap-3 shrink-0'>
            <div className='text-right'>
              <p className='text-sm font-bold text-foreground tabular-nums'>
                {meal.totalKcal ?? '—'}
              </p>
              <p className='text-[10px] text-muted-foreground uppercase tracking-wider font-semibold'>
                kcal
              </p>
            </div>
            <div
              className={`text-muted-foreground/80 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
            >
              <ChevronDown size={16} />
            </div>
          </div>
        </div>

        {/* Macro pills */}
        <div className='mt-3.5 flex flex-wrap gap-2'>
          {meal.proteinG != null && (
            <span className='rounded-full bg-info/10 px-2.5 py-0.5 text-[10px] font-semibold text-info'>
              P: {Math.round(meal.proteinG)}g
            </span>
          )}
          {meal.carbsG != null && (
            <span className='rounded-full bg-warning/10 px-2.5 py-0.5 text-[10px] font-semibold text-warning'>
              C: {Math.round(meal.carbsG)}g
            </span>
          )}
          {meal.fatG != null && (
            <span className='rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400'>
              F: {Math.round(meal.fatG)}g
            </span>
          )}
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className='overflow-hidden'
          >
            <div className='border-t border-border/40 px-4 py-3 space-y-2 bg-muted/20'>
              <p className='text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2'>
                Ingredients
              </p>
              {meal.foods.length > 0 ? (
                meal.foods.map((food, i) => (
                  <div key={i} className='flex items-center justify-between text-xs'>
                    <span className='text-foreground/80'>{food.foodName}</span>
                    <span className='text-muted-foreground font-medium tabular-nums'>
                      {food.amountG ? `${food.amountG}g` : ''}
                      {food.calories ? ` · ${food.calories}kcal` : ''}
                    </span>
                  </div>
                ))
              ) : (
                <p className='text-xs text-muted-foreground'>No ingredients listed</p>
              )}

              <div className='pt-3 mt-2 border-t border-border/10 flex justify-between items-center'>
                <Button
                  size='sm'
                  variant='ghost'
                  className='h-8 px-3 text-[11px] text-emerald-500 hover:bg-emerald-500/10 rounded-xl gap-1.5 font-bold transition-colors'
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlayVideo(meal.foods?.[0]?.foodName || meal.mealName);
                  }}
                >
                  <PlayCircle size={12} className='stroke-[2.5]' />
                  Watch Video Guide
                </Button>

                <Button
                  size='sm'
                  variant='ghost'
                  className='h-8 px-3 text-[11px] text-primary hover:bg-primary/10 rounded-xl gap-1.5 font-medium transition-colors'
                  onClick={(e) => {
                    e.stopPropagation();
                    onSwap(meal.id);
                  }}
                  disabled={isSwapping}
                >
                  {isSwapping ? (
                    <>
                      <RefreshCw size={12} className='animate-spin' /> Swapping…
                    </>
                  ) : (
                    <>
                      <RefreshCw size={12} /> Swap with AI
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function MealPlanClient({
  allPlans,
  targetKcal,
  targetProtein,
  targetCarbs,
  targetFat,
  hasplan,
  generating
}: Props) {
  const router = useRouter();
  const todayDayNum = new Date().getDay() === 0 ? 7 : new Date().getDay();

  const [activeWeekIdx, setActiveWeekIdx] = useState(0);
  const [selectedDay, setSelectedDay] = useState(todayDayNum);
  const [swappingId, setSwappingId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [durationWeeks, setDurationWeeks] = useState(1);
  const [stage, setStage] = useState(0);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);

  // Preferred cafe selection context
  const [foodProviders, setFoodProviders] = useState<any[]>([]);
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);

  useEffect(() => {
    if (!hasplan) {
      fetch('/api/user/select-wellness')
        .then((res) => res.json())
        .then((data) => {
          if (data.profile) {
            setSelectedFoodId(data.profile.selectedFoodProviderId);
          }
        })
        .catch((err) => console.error('Error fetching selections:', err));

      fetch('/api/locations/food-providers')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setFoodProviders(data.filter((f: any) => f.isActive));
          }
        })
        .catch((err) => console.error('Error fetching food providers:', err));
    }
  }, [hasplan]);

  const handleSelectCafe = async (cafeId: string | null) => {
    setSelectedFoodId(cafeId);
    try {
      await fetch('/api/user/select-wellness', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedFoodProviderId: cafeId
        })
      });
      if (cafeId) {
        toast.success('Preferred cafe menu linked for meal plan generation!');
      } else {
        toast.info('Preferred cafe cleared.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to link preferred cafe.');
    }
  };

  const activePlan = allPlans[activeWeekIdx] || null;
  const weekPlan = activePlan?.weekPlan || [];
  const dayData = weekPlan.find((d) => d.dayNumber === selectedDay);

  const carbType = CARB_TYPE[selectedDay];
  const CarbIcon = carbType?.icon || Zap;

  let dayTargetCarbs = targetCarbs;
  let dayTargetFat = targetFat;

  if (selectedDay === 1 || selectedDay === 3 || selectedDay === 5) {
    dayTargetCarbs = Math.round(targetCarbs * 1.25);
    dayTargetFat = Math.round(targetFat * 0.75);
  } else if (selectedDay === 2 || selectedDay === 4 || selectedDay === 6) {
    dayTargetCarbs = Math.round(targetCarbs * 0.6);
    dayTargetFat = Math.round(targetFat * 1.35);
  }
  const dayTargetKcal = Math.round(targetProtein * 4 + dayTargetCarbs * 4 + dayTargetFat * 9);

  const stages = [
    'Analyzing Physical Profile & Onboarding Preferences...',
    'Querying Database Recipes & Sourcing Ingredients...',
    'Synthesizing customized day-by-day routines with Gemini 3.5...',
    'Retrieving instructional YouTube video tutorials for every item...',
    'Committing custom program details securely to database...'
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setStage(0);
      interval = setInterval(() => {
        setStage((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
      }, 5000);
    }
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating]);

  async function handleSwapMeal(mealId: string) {
    setSwappingId(mealId);
    try {
      const res = await fetch('/api/meals/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mealId })
      });
      if (res.ok) {
        toast.success('Meal swapped!');
        router.refresh();
      } else {
        const d = await res.json();
        toast.error(d.error || 'Failed to swap');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSwappingId(null);
    }
  }

  async function handleGenerate() {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/coach/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planType: 'meal', durationWeeks })
      });

      if (res.ok) {
        toast.success('New meal plan generated!');
        window.location.reload();
      } else {
        toast.error('Failed to generate meal plan');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setIsGenerating(false);
    }
  }

  const handlePlayVideo = (name: string) => {
    toast.info('Loading YouTube recipe guide...');
    fetch(`/api/meals/youtube?q=${encodeURIComponent(name + ' recipe')}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.videoId) {
          setYtVideoId(data.videoId);
        } else {
          toast.error('Recipe video currently unavailable.');
        }
      })
      .catch(() => toast.error('Error fetching video.'));
  };

  if (!hasplan) {
    return (
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Meal Plan</h1>
          <p className='text-sm text-muted-foreground mt-1'>Your AI-powered nutrition dashboard</p>
        </div>

        {!isGenerating ? (
          <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-8 md:p-16 flex flex-col items-center text-center gap-5 max-w-xl mx-auto shadow-xl relative overflow-hidden'>
            {/* Background glowing effects */}
            <div className='absolute -top-16 -left-16 w-32 h-32 bg-primary/10 rounded-full blur-xl pointer-events-none' />
            <div className='absolute -bottom-16 -right-16 w-32 h-32 bg-primary/10 rounded-full blur-xl pointer-events-none' />

            <div className='w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/20 to-brand-600/20 flex items-center justify-center shadow-xs text-primary relative z-10 border border-primary/20'>
              <CustomIcons.Nutrition size={32} className='text-primary' />
            </div>

            <div className='space-y-2 relative z-10'>
              <h2 className='text-xl font-bold'>No Active Meal Plan</h2>
              <p className='text-muted-foreground text-xs max-w-sm mx-auto leading-relaxed'>
                Unlock specialized calorie splits, carb cycling protocols, authentic
                Ethiopian/International cuisines, and macro tracking.
              </p>
            </div>

            {/* Premium Duration Selector */}
            <div className='w-full max-w-xs space-y-2 mt-4 relative z-10'>
              <label className='text-[10px] uppercase font-bold text-muted-foreground tracking-wider block text-left'>
                Choose Plan Duration
              </label>
              <div className='grid grid-cols-4 gap-1.5'>
                {[
                  { val: 1, lbl: '7 Days' },
                  { val: 2, lbl: '2 Weeks' },
                  { val: 3, lbl: '3 Weeks' },
                  { val: 4, lbl: '1 Month' }
                ].map((d) => (
                  <button
                    key={d.val}
                    onClick={() => setDurationWeeks(d.val)}
                    className={`py-2 rounded-xl border font-bold text-[10px] transition-all ${
                      durationWeeks === d.val
                        ? 'border-primary bg-primary/15 text-primary scale-102 font-black shadow-xs'
                        : 'border-border/40 hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    {d.lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Cafe Selector */}
            <div className='w-full max-w-xs space-y-2 mt-4 relative z-10 text-left'>
              <label className='text-[10px] uppercase font-bold text-muted-foreground tracking-wider block'>
                Integrate Cafe Menu (Optional)
              </label>
              <select
                value={selectedFoodId || ''}
                onChange={(e) => handleSelectCafe(e.target.value || null)}
                className='w-full text-xs bg-muted/65 border border-border/40 rounded-xl px-3 py-2.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary'
              >
                <option value=''>None (Standard AI Generation)</option>
                {foodProviders.map((fp) => (
                  <option key={fp.id} value={fp.id}>
                    {fp.name} ({fp.address})
                  </option>
                ))}
              </select>
              <p className='text-[9px] text-muted-foreground leading-normal'>
                If chosen, the AI will prioritize dishes and calorie structures directly from this
                cafe's clean menu.
              </p>
            </div>

            <Button
              className='bg-primary text-primary-foreground hover:bg-primary/95 px-8 h-11 rounded-xl shadow-md transition-all duration-300 hover:shadow-lg mt-4 w-full max-w-xs font-black tracking-tight'
              onClick={handleGenerate}
              disabled={isGenerating || generating}
            >
              <Sparkles size={16} className='mr-2' />
              Generate My Plan
            </Button>
            <p className='text-[10px] text-muted-foreground/90'>
              Takes ~15 seconds · Fully saved & synced
            </p>
          </div>
        ) : (
          /* Premium Staged Loader Visualizer */
          <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-8 md:p-12 flex flex-col items-center justify-center max-w-md mx-auto shadow-2xl'>
            <Loader2 className='h-10 w-10 text-primary animate-spin mb-4' />
            <h4 className='text-sm font-black text-foreground mb-1'>
              Building Your Custom Nutrition Plan...
            </h4>
            <p className='text-xs text-muted-foreground max-w-xs text-center mx-auto mb-6 leading-relaxed'>
              Synthesizing calorie splits, batch-prep guidelines, and fetching YouTube form guides.
            </p>

            <div className='w-full text-left space-y-3.5 mt-2 max-w-xs mx-auto'>
              {stages.map((txt, idx) => {
                const isActive = stage === idx;
                const isCompleted = stage > idx;
                return (
                  <div key={idx} className='flex items-start gap-2.5 text-[11px] leading-relaxed'>
                    <div className='shrink-0 mt-0.5'>
                      {isCompleted ? (
                        <div className='h-4.5 w-4.5 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/35'>
                          <Check size={9} className='stroke-[3]' />
                        </div>
                      ) : isActive ? (
                        <Loader2 className='h-4.5 w-4.5 text-primary animate-spin' />
                      ) : (
                        <div className='h-4.5 w-4.5 rounded-full bg-muted border border-border/30 flex items-center justify-center text-[8px] font-bold text-muted-foreground'>
                          {idx + 1}
                        </div>
                      )}
                    </div>
                    <span
                      className={`font-semibold ${isActive ? 'text-primary' : isCompleted ? 'text-emerald-500/90' : 'text-muted-foreground/70'}`}
                    >
                      {txt}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  const totalWeekKcal = weekPlan.reduce((a, d) => a + d.totalKcal, 0);
  const avgKcal = Math.round(totalWeekKcal / 7);

  return (
    <div className='space-y-6 relative'>
      {/* Video Modal Overlay */}
      <AnimatePresence>
        {ytVideoId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 bg-black/90 z-50 flex flex-col justify-center items-center p-4 backdrop-blur-sm'
          >
            <button
              onClick={() => setYtVideoId(null)}
              className='absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors'
            >
              <X size={20} />
            </button>
            <div className='w-full max-w-2xl aspect-video rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black'>
              <iframe
                className='w-full h-full'
                src={`https://www.youtube.com/embed/${ytVideoId}?autoplay=1`}
                title='YouTube recipe guide'
                frameBorder='0'
                allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                allowFullScreen
              />
            </div>
            <p className='text-xs text-white/60 font-semibold mt-4 flex items-center gap-1.5'>
              <Info size={12} className='text-primary' />
              Click outside or X button to close player
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>Meal Plan</h1>
          <p className='text-sm text-muted-foreground mt-0.5'>
            Active Program · {allPlans.length} Week{allPlans.length > 1 ? 's' : ''} Plan · Avg{' '}
            {avgKcal} kcal/day
          </p>
        </div>

        {/* Dynamic Week Switcher Tab Bar (Only if multi-week) */}
        {allPlans.length > 1 && (
          <div className='flex bg-muted/30 border border-border/30 rounded-xl p-1 gap-1'>
            {allPlans.map((p, idx) => (
              <button
                key={p.id}
                onClick={() => {
                  setActiveWeekIdx(idx);
                }}
                className={`px-3 py-1.5 text-[11px] font-bold rounded-lg transition-all ${
                  activeWeekIdx === idx
                    ? 'bg-primary text-primary-foreground shadow-xs scale-102'
                    : 'hover:bg-muted/70 text-muted-foreground'
                }`}
              >
                Week {p.weekNumber}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Day selector strip */}
      <div className='grid grid-cols-7 gap-1.5 sm:gap-2'>
        {DAY_NAMES_SHORT.map((name, i) => {
          const dayNum = i + 1;
          const day = weekPlan.find((d) => d.dayNumber === dayNum);
          const isToday = dayNum === todayDayNum;
          const isSelected = dayNum === selectedDay;
          const ct = CARB_TYPE[dayNum];
          const CtIcon = ct?.icon || Zap;

          return (
            <button
              key={name}
              onClick={() => setSelectedDay(dayNum)}
              className={`rounded-2xl p-2 text-center transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isSelected
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105'
                  : isToday
                    ? 'bg-primary/10 border border-primary/25 text-primary'
                    : 'bg-muted/40 hover:bg-muted/70 text-foreground'
              }`}
            >
              <p
                className={`text-[10px] font-bold uppercase tracking-wide ${isSelected ? 'text-primary-foreground' : isToday ? 'text-primary' : 'text-muted-foreground'}`}
              >
                {name}
              </p>
              <div className='flex justify-center mt-1'>
                <CtIcon
                  size={10}
                  className={isSelected ? 'text-primary-foreground/80' : ct?.color}
                />
              </div>
              {day && (
                <p
                  className={`text-[9px] mt-0.5 font-bold tabular-nums ${isSelected ? 'text-primary-foreground/70' : 'text-muted-foreground/80'}`}
                >
                  {Math.round((day.totalKcal / 1000) * 10) / 10}k
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Day content */}
      <AnimatePresence mode='wait'>
        <motion.div
          key={selectedDay}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          {dayData ? (
            <div className='space-y-5'>
              {/* Day hero card */}
              <div className='overflow-hidden border border-primary/10 bg-gradient-to-br from-primary/10 to-brand-600/5 dark:from-primary/15 dark:to-brand-900/10 rounded-2xl p-5 shadow-xs'>
                <div className='flex items-start justify-between mb-4'>
                  <div>
                    <p className='text-muted-foreground/90 text-xs font-semibold uppercase tracking-wider'>
                      {DAY_NAMES_LONG[selectedDay - 1]}
                    </p>
                    <h2 className='text-foreground text-2xl font-black mt-1 tabular-nums'>
                      {dayData.totalKcal.toLocaleString()} kcal
                    </h2>
                  </div>
                  {carbType && (
                    <div
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border ${carbType.bg} ${carbType.color}`}
                    >
                      <CarbIcon size={12} className='stroke-[2.5]' />
                      {carbType.label}
                    </div>
                  )}
                </div>

                {/* Calorie progress bar */}
                <div className='mb-5'>
                  <div className='flex justify-between text-[11px] text-muted-foreground font-semibold mb-1.5'>
                    <span>Daily Intake Target</span>
                    <span className='text-primary font-bold'>
                      {Math.round((dayData.totalKcal / dayTargetKcal) * 100)}% of target
                    </span>
                  </div>
                  <div className='h-2 rounded-full bg-muted overflow-hidden'>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(100, (dayData.totalKcal / dayTargetKcal) * 100)}%`
                      }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className='h-full rounded-full bg-primary'
                    />
                  </div>
                </div>

                {/* Macro rings */}
                <div className='flex justify-around items-center gap-2 pt-2 border-t border-border/10'>
                  <MacroRing
                    value={Math.round(dayData.proteinG)}
                    target={targetProtein}
                    gradientId='macro-protein'
                    gradientColors={['#06b6d4', '#3b82f6']}
                    label='Protein'
                    unit='g'
                  />
                  <MacroRing
                    value={Math.round(dayData.meals.reduce((a, m) => a + (m.carbsG ?? 0), 0))}
                    target={dayTargetCarbs}
                    gradientId='macro-carbs'
                    gradientColors={['#fbbf24', '#f97316']}
                    label='Carbs'
                    unit='g'
                  />
                  <MacroRing
                    value={Math.round(dayData.meals.reduce((a, m) => a + (m.fatG ?? 0), 0))}
                    target={dayTargetFat}
                    gradientId='macro-fat'
                    gradientColors={['#f43f5e', '#ec4899']}
                    label='Fat'
                    unit='g'
                  />
                  <div className='flex flex-col items-center gap-1.5'>
                    <div className='w-14 h-14 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 flex items-center justify-center shadow-md relative overflow-hidden group hover:border-primary/45 transition-colors'>
                      <div className='absolute inset-0 bg-radial-gradient from-primary/10 via-transparent to-transparent opacity-60 pointer-events-none' />
                      <span className='text-xs font-black text-primary relative z-10'>
                        {dayData.meals.length}
                      </span>
                    </div>
                    <span className='text-[10px] text-muted-foreground font-black tracking-wide uppercase'>
                      Meals
                    </span>
                  </div>
                </div>

                {/* Carb cycling tip */}
                {carbType && (
                  <div className='mt-5 rounded-xl bg-card/70 border border-border/30 px-3.5 py-2'>
                    <p className='text-[11px] text-muted-foreground/95 leading-relaxed font-medium'>
                      <span className={`font-black ${carbType.color}`}>{carbType.label} Day</span> ·{' '}
                      {carbType.tip}
                    </p>
                  </div>
                )}
              </div>

              {/* Meal cards */}
              <div className='space-y-4'>
                {dayData.meals
                  .toSorted((a, b) => a.mealNumber - b.mealNumber)
                  .map((meal) => (
                    <MealCard
                      key={meal.id}
                      meal={meal}
                      onSwap={handleSwapMeal}
                      isSwapping={swappingId === meal.id}
                      onPlayVideo={handlePlayVideo}
                    />
                  ))}
              </div>
            </div>
          ) : (
            <div className='flex h-40 items-center justify-center rounded-2xl border border-dashed border-border bg-card/60'>
              <p className='text-sm text-muted-foreground'>No meals planned for this day</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
