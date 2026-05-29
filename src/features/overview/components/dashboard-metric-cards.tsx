'use client';

import { motion } from 'framer-motion';
import { Sparkles, Activity, Dumbbell, Flame } from 'lucide-react';

interface Props {
  tdee: number;
  targetKcal: number;
  currentStreak: number;
  weeklyWorkouts: number;
  planStatus: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; glow: string }> = {
  PENDING_REVIEW: {
    label: 'Pending',
    color: 'text-amber-500 dark:text-amber-400',
    bg: 'bg-amber-500/10 dark:bg-amber-400/20',
    glow: 'shadow-amber-500/10'
  },
  UNDER_REVIEW: {
    label: 'Reviewing',
    color: 'text-indigo-500 dark:text-indigo-400',
    bg: 'bg-indigo-500/10 dark:bg-indigo-400/20',
    glow: 'shadow-indigo-500/10'
  },
  APPROVED: {
    label: 'Approved',
    color: 'text-emerald-500 dark:text-emerald-400',
    bg: 'bg-emerald-500/10 dark:bg-emerald-400/20',
    glow: 'shadow-emerald-500/10'
  },
  FLAGGED: {
    label: 'Update Req',
    color: 'text-rose-500 dark:text-rose-400',
    bg: 'bg-rose-500/10 dark:bg-rose-400/20',
    glow: 'shadow-rose-500/10'
  }
};

export function DashboardMetricCards({
  tdee,
  targetKcal,
  currentStreak,
  weeklyWorkouts,
  planStatus
}: Props) {
  const caloricPct = tdee > 0 ? Math.min(100, Math.round((targetKcal / tdee) * 100)) : 0;
  const status = STATUS_CONFIG[planStatus] ?? STATUS_CONFIG.PENDING_REVIEW;

  const cards = [
    {
      id: 'calories',
      label: 'Calories Today',
      value: targetKcal > 0 ? targetKcal.toLocaleString() : '0',
      unit: 'kcal',
      sub: `of ${tdee.toLocaleString()}`,
      Icon: Flame,
      border:
        'border-orange-500/10 hover:border-orange-500/30 dark:border-orange-500/5 dark:hover:border-orange-500/25',
      iconBg: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
      progress: caloricPct,
      progressColor: 'from-orange-500 via-red-500 to-pink-500'
    },
    {
      id: 'streak',
      label: 'Active Streak',
      value: `${currentStreak}`,
      unit: 'days',
      sub: currentStreak > 0 ? 'Keep burning!' : 'Get started!',
      Icon: Activity,
      border:
        'border-amber-500/10 hover:border-amber-500/30 dark:border-amber-500/5 dark:hover:border-amber-500/25',
      iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      progress: Math.min(100, (currentStreak / 30) * 100),
      progressColor: 'from-amber-400 via-orange-400 to-yellow-500'
    },
    {
      id: 'workouts',
      label: 'Weekly Workouts',
      value: `${weeklyWorkouts}`,
      unit: 'sessions',
      sub: 'This week',
      Icon: Dumbbell,
      border:
        'border-cyan-500/10 hover:border-cyan-500/30 dark:border-cyan-500/5 dark:hover:border-cyan-500/25',
      iconBg: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
      progress: Math.min(100, (weeklyWorkouts / 5) * 100),
      progressColor: 'from-cyan-400 via-blue-500 to-indigo-500'
    },
    {
      id: 'plan',
      label: 'Meal Plan',
      value: status.label,
      unit: null,
      sub: 'AI review status',
      Icon: Sparkles,
      border:
        'border-purple-500/10 hover:border-purple-500/30 dark:border-purple-500/5 dark:hover:border-purple-500/25',
      iconBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      progress: planStatus === 'APPROVED' ? 100 : planStatus === 'UNDER_REVIEW' ? 65 : 30,
      progressColor: 'from-purple-400 via-violet-500 to-indigo-500',
      isStatus: true,
      statusObj: status
    }
  ];

  return (
    <div className='grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      {cards.map((card, i) => (
        <motion.div
          key={card.id}
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            type: 'spring',
            stiffness: 260,
            damping: 22,
            delay: i * 0.05
          }}
          className='group'
        >
          <div
            className={`relative h-full overflow-hidden border ${card.border} bg-card/60 backdrop-blur-sm rounded-2xl p-4 flex flex-col justify-between min-h-[135px] transition-all duration-300 hover:-translate-y-0.5 shadow-xs hover:shadow-md`}
          >
            {/* Glowing background blob */}
            <div className='absolute -right-10 -top-10 w-24 h-24 rounded-full bg-primary/5 opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500' />

            {/* Top Row: Icon + Label */}
            <div className='flex items-center justify-between gap-2'>
              <span className='text-[10px] font-black uppercase tracking-widest text-muted-foreground/80 line-clamp-1'>
                {card.label}
              </span>
              <div className={`p-1.5 rounded-lg ${card.iconBg} backdrop-blur-md`}>
                <card.Icon size={14} className='stroke-[2.5]' />
              </div>
            </div>

            {/* Middle Row: Metrics */}
            <div className='my-3'>
              {card.isStatus ? (
                <div className='flex flex-col'>
                  <span className={`text-lg font-black tracking-tight ${card.statusObj?.color}`}>
                    {card.value}
                  </span>
                  <span className='text-[10px] text-muted-foreground/75 mt-0.5 line-clamp-1'>
                    {card.sub}
                  </span>
                </div>
              ) : (
                <div className='flex flex-col'>
                  <div className='flex items-baseline gap-0.5'>
                    <span className='text-2xl font-black tracking-tight text-foreground tabular-nums leading-none'>
                      {card.value}
                    </span>
                    {card.unit && (
                      <span className='text-[10px] font-bold text-muted-foreground/80 lowercase'>
                        {card.unit}
                      </span>
                    )}
                  </div>
                  <span className='text-[10px] text-muted-foreground/70 mt-0.5 line-clamp-1'>
                    {card.sub}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom Row: Ultra-sleek Glow Progress Pill */}
            <div className='w-full'>
              <div className='h-1.5 w-full rounded-full bg-muted/60 overflow-hidden'>
                <motion.div
                  className={`h-full rounded-full bg-gradient-to-r ${card.progressColor}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${card.progress}%` }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: i * 0.05 + 0.1 }}
                />
              </div>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
