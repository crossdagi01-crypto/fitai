'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CustomIcons } from '@/components/custom-icons';
import { User, Target, Zap, Dumbbell, Sparkles } from 'lucide-react';

interface ProfileData {
  name: string;
  email: string;
  weightKg: number | null;
  heightCm: number | null;
  targetWeightKg: number | null;
  goal: string;
  activityLevel: string;
  daysPerWeek: number | null;
  currentStreak: number;
  totalWorkouts: number;
  plan: string;
}

interface Props {
  profile: ProfileData;
}

const GOALS = [
  { value: 'HEALTHY', label: 'Stay Healthy', Icon: CustomIcons.Nutrition },
  { value: 'MUSCLE_GAIN', label: 'Muscle Gain', Icon: CustomIcons.Strength },
  { value: 'WEIGHT_LOSS', label: 'Weight Loss', Icon: CustomIcons.StreakFlame },
  { value: 'WEIGHT_GAIN', label: 'Weight Gain', Icon: CustomIcons.Growth }
];

const ACTIVITY_LEVELS = [
  { value: 'SEDENTARY', label: 'Sedentary', desc: 'Little to no exercise' },
  { value: 'LIGHTLY_ACTIVE', label: 'Lightly Active', desc: '1–3 days/week' },
  { value: 'MODERATELY_ACTIVE', label: 'Moderately Active', desc: '3–5 days/week' },
  { value: 'VERY_ACTIVE', label: 'Very Active', desc: '6–7 days/week' },
  { value: 'ATHLETE', label: 'Athlete', desc: 'Competitive training daily' }
];

const PLAN_STYLE: Record<string, string> = {
  FREE: 'bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400',
  ESSENTIAL: 'bg-info/10 text-info border-info/20',
  PRO: 'bg-primary/10 text-primary border-primary/20',
  ELITE: 'bg-warning/10 text-warning border-warning/20'
};

export function ProfilePageClient({ profile }: Props) {
  const [form, setForm] = useState({
    name: profile.name,
    weightKg: profile.weightKg ?? '',
    heightCm: profile.heightCm ?? '',
    targetWeightKg: profile.targetWeightKg ?? '',
    goal: profile.goal,
    activityLevel: profile.activityLevel,
    daysPerWeek: profile.daysPerWeek ?? 4
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const set = (key: string, value: string | number) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          weightKg: form.weightKg ? Number(form.weightKg) : null,
          heightCm: form.heightCm ? Number(form.heightCm) : null,
          targetWeightKg: form.targetWeightKg ? Number(form.targetWeightKg) : null,
          goal: form.goal,
          activityLevel: form.activityLevel,
          daysPerWeek: Number(form.daysPerWeek)
        })
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className='space-y-6 max-w-2xl w-full'>
      {/* Header */}
      <div>
        <h1 className='text-2xl font-bold'>Profile & Goals</h1>
        <p className='text-sm text-muted-foreground mt-1'>
          Update your body metrics and fitness goals
        </p>
      </div>

      {/* Account summary */}
      <div className='rounded-2xl border border-border/40 bg-gradient-to-r from-primary/[0.03] to-brand-600/[0.03] dark:from-primary/[0.08] dark:to-brand-900/[0.05] p-5 flex flex-col sm:flex-row items-center gap-4 shadow-2xs'>
        <div className='flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-brand-600 text-2xl text-primary-foreground font-black shadow-md shadow-primary/20 shrink-0'>
          {profile.name.charAt(0).toUpperCase()}
        </div>
        <div className='flex-1 text-center sm:text-left'>
          <p className='font-bold text-foreground text-base'>{profile.name}</p>
          <p className='text-sm text-muted-foreground'>{profile.email}</p>
        </div>
        <div className='flex flex-col items-center sm:items-end gap-2 shrink-0'>
          <Badge
            variant='outline'
            className={`px-2.5 py-0.5 text-xs font-bold rounded-lg border uppercase tracking-wider ${PLAN_STYLE[profile.plan] ?? ''}`}
          >
            {profile.plan}
          </Badge>
          <div className='flex gap-3 text-[11px] font-semibold text-muted-foreground/80'>
            <span className='flex items-center gap-1'>
              <CustomIcons.StreakFlame size={12} /> {profile.currentStreak} day streak
            </span>
            <span className='flex items-center gap-1'>
              <CustomIcons.Strength size={12} /> {profile.totalWorkouts} workouts
            </span>
          </div>
        </div>
      </div>

      {/* Body Metrics */}
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-xs'>
        <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-4'>
          <User size={16} className='text-primary' />
          <h2 className='text-sm font-bold text-foreground'>Body Metrics</h2>
        </div>
        <div className='space-y-4'>
          <div>
            <label className='text-xs font-bold text-muted-foreground uppercase tracking-wider'>
              Display Name
            </label>
            <input
              type='text'
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className='mt-2 w-full rounded-xl border border-border/60 bg-background/50 px-3.5 py-2.5 text-sm outline-none text-foreground focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all duration-200'
            />
          </div>
          <div className='grid grid-cols-3 gap-3.5'>
            {[
              { key: 'weightKg', label: 'Current (kg)', placeholder: '75.5', step: '0.1' },
              { key: 'heightCm', label: 'Height (cm)', placeholder: '175', step: '1' },
              { key: 'targetWeightKg', label: 'Target (kg)', placeholder: '70.0', step: '0.1' }
            ].map(({ key, label, placeholder, step }) => (
              <div key={key}>
                <label className='text-[10px] font-black text-muted-foreground/80 uppercase tracking-wide line-clamp-1'>
                  {label}
                </label>
                <input
                  type='number'
                  step={step}
                  value={form[key as keyof typeof form] ?? ''}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={placeholder}
                  className='mt-2 w-full rounded-xl border border-border/60 bg-background/50 px-3.5 py-2.5 text-sm outline-none text-foreground focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all duration-200'
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Fitness Goal */}
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-xs'>
        <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-4'>
          <Target size={16} className='text-primary' />
          <h2 className='text-sm font-bold text-foreground'>Fitness Goal</h2>
        </div>
        <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-4'>
          {GOALS.map((g) => (
            <button
              key={g.value}
              onClick={() => set('goal', g.value)}
              className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                form.goal === g.value
                  ? 'border-primary bg-primary/10 ring-2 ring-primary/20 text-primary scale-[1.02]'
                  : 'hover:bg-muted/40 text-foreground border-border/60 bg-background/30'
              }`}
            >
              <span className='text-xl'>
                <g.Icon size={20} />
              </span>
              <span className='font-bold text-[11px] leading-tight'>{g.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Activity Level */}
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-xs'>
        <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-4'>
          <Zap size={16} className='text-primary' />
          <h2 className='text-sm font-bold text-foreground'>Activity Level</h2>
        </div>
        <div className='space-y-2.5'>
          {ACTIVITY_LEVELS.map((level) => (
            <button
              key={level.value}
              onClick={() => set('activityLevel', level.value)}
              className={`w-full flex items-center justify-between rounded-xl border p-3.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                form.activityLevel === level.value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'hover:bg-muted/40 text-foreground border-border/60 bg-background/20'
              }`}
            >
              <div>
                <p
                  className={`text-xs font-black uppercase tracking-wider ${form.activityLevel === level.value ? 'text-primary' : 'text-foreground'}`}
                >
                  {level.label}
                </p>
                <p className='text-xs text-muted-foreground/80 mt-0.5 font-medium'>{level.desc}</p>
              </div>
              {form.activityLevel === level.value && (
                <div className='h-5 w-5 rounded-full bg-primary flex items-center justify-center shadow-xs shrink-0 ml-2'>
                  <svg
                    width='10'
                    height='10'
                    viewBox='0 0 24 24'
                    fill='none'
                    stroke='white'
                    strokeWidth='3.5'
                  >
                    <path d='M20 6 9 17l-5-5' strokeLinecap='round' strokeLinejoin='round' />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Training schedule */}
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-xs'>
        <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-4'>
          <Dumbbell size={16} className='text-primary' />
          <h2 className='text-sm font-bold text-foreground'>Training Schedule</h2>
        </div>
        <div className='space-y-4'>
          <div className='flex items-center justify-between'>
            <label className='text-sm font-bold text-foreground'>Days per week</label>
            <span className='text-xl font-black text-primary tabular-nums'>{form.daysPerWeek}</span>
          </div>
          <input
            type='range'
            min='1'
            max='7'
            value={form.daysPerWeek}
            onChange={(e) => set('daysPerWeek', Number(e.target.value))}
            className='w-full accent-primary bg-muted rounded-lg h-2 cursor-pointer appearance-none'
          />
          <div className='flex justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground/80'>
            <span>1 day</span>
            <span>7 days</span>
          </div>
        </div>
      </div>

      {/* Save */}
      <motion.div whileTap={{ scale: 0.985 }} className='w-full'>
        <Button
          onClick={handleSave}
          disabled={saving}
          className='w-full bg-primary hover:bg-primary/95 text-primary-foreground h-12 rounded-xl text-sm font-bold shadow-xs hover:shadow-md transition-all duration-300'
          size='lg'
        >
          {saved ? (
            <span className='flex items-center gap-1.5'>
              <Sparkles size={16} /> Profile Saved!
            </span>
          ) : saving ? (
            'Saving Profile...'
          ) : (
            'Save Profile Changes'
          )}
        </Button>
      </motion.div>
    </div>
  );
}
