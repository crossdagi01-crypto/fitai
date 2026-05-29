'use client';

import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { CustomIcons } from '@/components/custom-icons';

interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}
interface Props {
  consumed: Macros;
  targets: Macros;
}

function AnimatedRing({
  pct,
  size = 140,
  strokeWidth = 12,
  gradient
}: {
  pct: number;
  size?: number;
  strokeWidth?: number;
  gradient: string;
}) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const dash = Math.min(1, pct / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className='-rotate-90'>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill='none'
        stroke='currentColor'
        strokeWidth={strokeWidth}
        className='text-muted/25'
      />
      <defs>
        <linearGradient id={gradient} x1='0%' y1='0%' x2='100%' y2='0%'>
          {gradient === 'calGrad' ? (
            <>
              <stop offset='0%' stopColor='#4F8EF7' />
              <stop offset='100%' stopColor='#7B5EA7' />
            </>
          ) : gradient === 'proGrad' ? (
            <>
              <stop offset='0%' stopColor='#3B82F6' />
              <stop offset='100%' stopColor='#1D4ED8' />
            </>
          ) : gradient === 'carbGrad' ? (
            <>
              <stop offset='0%' stopColor='#F59E0B' />
              <stop offset='100%' stopColor='#D97706' />
            </>
          ) : (
            <>
              <stop offset='0%' stopColor='#EC4899' />
              <stop offset='100%' stopColor='#BE185D' />
            </>
          )}
        </linearGradient>
      </defs>
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill='none'
        stroke={`url(#${gradient})`}
        strokeWidth={strokeWidth}
        strokeLinecap='round'
        strokeDasharray={`${dash} ${c}`}
        initial={{ strokeDasharray: `0 ${c}` }}
        animate={{ strokeDasharray: `${dash} ${c}` }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
      />
    </svg>
  );
}

function MacroCircle({
  label,
  consumed,
  target,
  unit,
  color,
  gradient
}: {
  label: string;
  consumed: number;
  target: number;
  unit?: string;
  color: string;
  gradient: string;
}) {
  const pct = target > 0 ? Math.min(100, (consumed / target) * 100) : 0;
  const r = 24;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  return (
    <div className='flex flex-col items-center gap-1.5'>
      <div className='relative w-16 h-16 flex items-center justify-center'>
        <svg width='64' height='64' viewBox='0 0 64 64' className='-rotate-90 absolute'>
          <circle
            cx='32'
            cy='32'
            r={r}
            fill='none'
            stroke='currentColor'
            strokeWidth='6'
            className='text-muted/20'
          />
          <motion.circle
            cx='32'
            cy='32'
            r={r}
            fill='none'
            stroke={color}
            strokeWidth='6'
            strokeLinecap='round'
            strokeDasharray={`0 ${c}`}
            animate={{ strokeDasharray: `${dash} ${c}` }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
          />
        </svg>
        <div className='text-center z-10'>
          <p className='text-[11px] font-bold'>{Math.round(consumed)}</p>
          <p className='text-[8px] text-muted-foreground'>{unit ?? 'g'}</p>
        </div>
      </div>
      <div className='text-center'>
        <p className='text-[10px] font-semibold'>{label}</p>
        <p className='text-[9px] text-muted-foreground'>
          {Math.round(target)}
          {unit ?? 'g'}
        </p>
      </div>
    </div>
  );
}

export function MacroProgressCard({ consumed, targets }: Props) {
  const calPct =
    targets.calories > 0
      ? Math.min(100, Math.round((consumed.calories / targets.calories) * 100))
      : 0;
  const remaining = Math.max(0, targets.calories - consumed.calories);

  return (
    <Card className='overflow-hidden border-0 bg-gradient-to-br from-[#0B1120] via-[#0F1729] to-[#1A1040] shadow-2xl'>
      <CardContent className='p-5'>
        {/* Header */}
        <div className='flex items-center justify-between mb-5'>
          <div>
            <p className='text-white/50 text-[11px] font-semibold uppercase tracking-wider'>
              Today's Nutrition
            </p>
            <p className='text-white font-bold text-sm mt-0.5'>Macro Tracker</p>
          </div>
          <div className='w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center'>
            <CustomIcons.Report size={16} className='text-[#4F8EF7]' />
          </div>
        </div>

        {/* Calorie ring + center info */}
        <div className='flex justify-center mb-5'>
          <div className='relative flex items-center justify-center'>
            <AnimatedRing pct={calPct} size={140} strokeWidth={12} gradient='calGrad' />
            <div className='absolute text-center'>
              <motion.p
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 }}
                className='text-white text-2xl font-black tabular-nums'
              >
                {consumed.calories > 0 ? consumed.calories.toLocaleString() : '—'}
              </motion.p>
              <p className='text-white/40 text-[10px]'>kcal</p>
              <p className='text-white/60 text-[11px] font-semibold mt-0.5'>{calPct}%</p>
            </div>
          </div>
        </div>

        {/* Remaining label */}
        <div className='text-center mb-5'>
          <p className='text-white/50 text-xs'>
            <span className='text-white font-semibold'>{remaining.toLocaleString()}</span> kcal
            remaining
            {' · '}target <span className='text-white/70'>{targets.calories.toLocaleString()}</span>
          </p>
        </div>

        {/* Macro circles */}
        <div className='grid grid-cols-3 gap-2'>
          <MacroCircle
            label='Protein'
            consumed={consumed.protein}
            target={targets.protein}
            color='#4F8EF7'
            gradient='proGrad'
          />
          <MacroCircle
            label='Carbs'
            consumed={consumed.carbs}
            target={targets.carbs}
            color='#F59E0B'
            gradient='carbGrad'
          />
          <MacroCircle
            label='Fat'
            consumed={consumed.fat}
            target={targets.fat}
            color='#EC4899'
            gradient='fatGrad'
          />
        </div>

        {/* Progress bar */}
        <div className='mt-4'>
          <div className='h-1.5 rounded-full bg-white/10 overflow-hidden'>
            <motion.div
              className='h-full rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]'
              initial={{ width: 0 }}
              animate={{ width: `${calPct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
            />
          </div>
          <div className='flex justify-between text-[10px] text-white/30 mt-1'>
            <span>0</span>
            <span>{targets.calories.toLocaleString()} kcal</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
