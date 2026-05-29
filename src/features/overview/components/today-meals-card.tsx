'use client';

import Link from 'next/link';
import { ChefHat, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MealFood {
  foodName: string;
  amountG: number | null;
  calories: number | null;
}

interface Meal {
  mealName: string;
  scheduledAt: string | null;
  totalKcal: number | null;
  foods: MealFood[];
}

interface Props {
  meals: Meal[];
  targetKcal: number;
  hasPlan?: boolean;
}

export function TodayMealsCard({ meals, targetKcal, hasPlan = true }: Props) {
  const totalConsumed = meals.reduce((sum, m) => sum + (m.totalKcal ?? 0), 0);
  const pct = targetKcal > 0 ? Math.min(100, (totalConsumed / targetKcal) * 100) : 0;

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col justify-between p-5 space-y-4'>
      {/* Title block */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-primary/5 text-primary border border-primary/10'>
            <ChefHat size={14} className='stroke-[2.5]' />
          </div>
          <h3 className='text-sm font-bold text-foreground'>Today&apos;s Meals</h3>
        </div>
        <Link
          href='/dashboard/meals'
          className='text-[10px] font-bold text-primary hover:text-primary/80 flex items-center gap-0.5 uppercase tracking-wider'
        >
          <span>View Plan</span>
          <ArrowUpRight size={10} />
        </Link>
      </div>

      {/* Progress */}
      <div className='space-y-1'>
        <div className='flex justify-between text-[10px] font-bold text-muted-foreground/80'>
          <span>{totalConsumed.toLocaleString()} kcal consumed</span>
          <span>{targetKcal.toLocaleString()} kcal target</span>
        </div>
        <div className='h-1.5 w-full rounded-full bg-muted/40 overflow-hidden'>
          <div
            className='h-full rounded-full bg-gradient-to-r from-primary to-purple-600 transition-all duration-500'
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Content list or empty state */}
      {!hasPlan ? (
        <div className='rounded-xl border border-dashed border-border/20 bg-background/25 py-6 px-4 text-center flex flex-col items-center justify-center'>
          <div className='w-10 h-10 rounded-full bg-primary/5 border border-primary/10 flex items-center justify-center text-primary/80 mb-2.5 animate-pulse'>
            <ChefHat size={18} className='stroke-[2.5]' />
          </div>
          <h4 className='text-xs font-bold text-foreground'>No Meal Plan Yet</h4>
          <p className='text-[10px] text-muted-foreground/75 mt-1 max-w-[200px] leading-normal'>
            Generate your personalized AI-powered 7-day meal plan to start tracking your daily
            nutrition.
          </p>
          <Button
            size='sm'
            asChild
            className='mt-3.5 bg-primary text-primary-foreground font-bold text-[10px] h-8 rounded-lg'
          >
            <Link href='/dashboard/meals'>Generate Meal Plan</Link>
          </Button>
        </div>
      ) : meals.length === 0 ? (
        <div className='rounded-xl border border-dashed border-border/20 bg-background/25 py-6 px-4 text-center flex flex-col items-center justify-center'>
          <div className='w-10 h-10 rounded-full bg-muted/40 flex items-center justify-center text-muted-foreground/60 mb-2.5'>
            <ChefHat size={18} />
          </div>
          <h4 className='text-xs font-bold text-foreground'>No Meals Scheduled</h4>
          <p className='text-[10px] text-muted-foreground/75 mt-1 max-w-[200px] leading-normal'>
            No meals have been scheduled for today in your active plan.
          </p>
        </div>
      ) : (
        <div className='space-y-2 max-h-[220px] overflow-y-auto pr-0.5'>
          {meals.map((meal, i) => (
            <div
              key={i}
              className='flex items-center justify-between gap-3 text-xs bg-muted/15 border border-border/10 rounded-xl p-3'
            >
              <div className='min-w-0'>
                <p className='font-semibold text-foreground truncate'>{meal.mealName}</p>
                <div className='flex items-center gap-1.5 mt-0.5 text-muted-foreground text-[10px] font-medium'>
                  {meal.scheduledAt && <span>{meal.scheduledAt}</span>}
                  {meal.scheduledAt && <span className='text-muted-foreground/30'>•</span>}
                  <span className='truncate max-w-[150px]'>
                    {meal.foods.map((f) => f.foodName).join(', ')}
                  </span>
                </div>
              </div>
              <div className='text-right shrink-0'>
                <p className='font-bold text-foreground tabular-nums'>{meal.totalKcal ?? '?'}</p>
                <p className='text-[9px] font-bold text-muted-foreground/60 uppercase'>kcal</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
