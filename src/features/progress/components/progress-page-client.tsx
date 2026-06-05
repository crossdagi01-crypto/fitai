'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WeightLineChart } from './weight-line-chart';
import { VolumeBarChart } from './volume-bar-chart';
import { MacroDonutChart } from './macro-donut-chart';
import { ProgressLogForm, type LogEntry } from './progress-log-form';
import { CustomIcons } from '@/components/custom-icons';
import { Activity, ClipboardList } from 'lucide-react';

interface ProgressLog {
  id: string;
  loggedAt: string;
  weightKg: number | null;
  bodyFatPct: number | null;
  energyLevel: number | null;
  sleepHours: number | null;
  waterCups: number | null;
  moodScore: number | null;
  // Measurements
  chestCm?: number | null;
  waistCm?: number | null;
  hipsCm?: number | null;
  armsCm?: number | null;
  thighsCm?: number | null;
}

interface VolumeDay {
  day: string;
  volume: number;
  sessions: number;
}

interface Profile {
  weightKg: number | null;
  targetWeightKg: number | null;
  currentStreak: number;
  longestStreak: number;
  totalWorkouts: number;
  tdee: number | null;
}

interface MacroTotals {
  protein: number;
  carbs: number;
  fat: number;
}

interface Props {
  logs: ProgressLog[];
  volumeWeek: VolumeDay[];
  profile: Profile | null;
  todayMacros: MacroTotals;
  targetMacros: { protein: number; carbs: number; fat: number };
}

const STAT_CARDS = (profile: Profile | null, logs: ProgressLog[]) => [
  {
    Icon: Activity,
    label: 'Current Weight',
    value: profile?.weightKg ? `${profile.weightKg} kg` : '—',
    sub: profile?.targetWeightKg
      ? `Target: ${profile.targetWeightKg} kg`
      : 'Set a target in profile',
    color:
      'border-blue-500/10 hover:border-blue-500/35 bg-blue-500/[0.03] dark:bg-blue-500/[0.05] text-blue-600 dark:text-blue-400'
  },
  {
    Icon: CustomIcons.StreakFlame,
    label: 'Streak',
    value: `${profile?.currentStreak ?? 0} days`,
    sub: `Best: ${profile?.longestStreak ?? 0} days`,
    color:
      'border-orange-500/10 hover:border-orange-500/35 bg-orange-500/[0.03] dark:bg-orange-500/[0.05] text-orange-600 dark:text-orange-400'
  },
  {
    Icon: CustomIcons.Strength,
    label: 'Total Workouts',
    value: `${profile?.totalWorkouts ?? 0}`,
    sub: 'Since joining',
    color:
      'border-purple-500/10 hover:border-purple-500/35 bg-purple-500/[0.03] dark:bg-purple-500/[0.05] text-purple-600 dark:text-purple-400'
  },
  {
    Icon: CustomIcons.Sleep,
    label: 'Avg Sleep',
    value: (() => {
      const withSleep = logs.filter((l) => l.sleepHours);
      if (!withSleep.length) return '—';
      const avg = withSleep.reduce((a, l) => a + (l.sleepHours ?? 0), 0) / withSleep.length;
      return `${avg.toFixed(1)}h`;
    })(),
    sub: 'Last 30 days',
    color:
      'border-indigo-500/10 hover:border-indigo-500/35 bg-indigo-500/[0.03] dark:bg-indigo-500/[0.05] text-indigo-600 dark:text-indigo-400'
  }
];

export function ProgressPageClient({
  logs,
  volumeWeek,
  profile,
  todayMacros,
  targetMacros
}: Props) {
  const [localLogs, setLocalLogs] = useState(logs);
  const [tab, setTab] = useState<'weight' | 'volume' | 'macros'>('weight');

  async function handleLogSubmit(entry: LogEntry) {
    const res = await fetch('/api/progress/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    });
    if (res.ok) {
      const newLog: ProgressLog = {
        id: Date.now().toString(),
        loggedAt: new Date().toISOString(),
        ...entry
      };
      setLocalLogs((prev) => [...prev, newLog]);
    }
  }

  const weightData = localLogs.map((l) => ({
    date: l.loggedAt,
    weightKg: l.weightKg
  }));

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div>
        <h1 className='text-2xl font-bold'>My Progress</h1>
        <p className='mt-1 text-sm text-muted-foreground'>
          Track weight, training volume, and nutrition trends
        </p>
      </div>

      {/* Stat cards */}
      <div className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
        {STAT_CARDS(profile, localLogs).map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className='group'
          >
            <div
              className={`relative overflow-hidden border ${stat.color.split(' ')[0]} ${stat.color.split(' ')[1]} ${stat.color.split(' ')[2]} dark:${stat.color.split(' ')[3]} rounded-2xl p-4 flex flex-col min-h-[110px] justify-between shadow-2xs hover:shadow-sm transition-all duration-300`}
            >
              <div className='mb-2'>
                <stat.Icon size={22} className='stroke-[2]' />
              </div>
              <div>
                <div className='text-xl font-black text-foreground'>{stat.value}</div>
                <div className='text-xs font-bold text-muted-foreground mt-0.5 leading-tight'>
                  {stat.label}
                </div>
                <div className='text-[10px] font-semibold text-muted-foreground/70 mt-1'>
                  {stat.sub}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-xs'>
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList className='grid w-full grid-cols-3 bg-muted/50 p-1 rounded-xl h-10'>
            <TabsTrigger
              value='weight'
              className='flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg'
            >
              <CustomIcons.Growth size={13} /> Weight
            </TabsTrigger>
            <TabsTrigger
              value='volume'
              className='flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg'
            >
              <CustomIcons.Strength size={13} /> Volume
            </TabsTrigger>
            <TabsTrigger
              value='macros'
              className='flex items-center justify-center gap-1.5 text-xs font-semibold rounded-lg'
            >
              <CustomIcons.Nutrition size={13} /> Macros
            </TabsTrigger>
          </TabsList>
          <TabsContent value='weight' className='mt-5 focus-visible:outline-none'>
            <WeightLineChart
              data={weightData}
              targetWeight={profile?.targetWeightKg}
              startWeight={weightData[0]?.weightKg ?? null}
            />
          </TabsContent>
          <TabsContent value='volume' className='mt-5 focus-visible:outline-none'>
            <VolumeBarChart data={volumeWeek} />
          </TabsContent>
          <TabsContent value='macros' className='mt-5 focus-visible:outline-none'>
            <div className='flex justify-center'>
              <MacroDonutChart
                protein={todayMacros.protein}
                carbs={todayMacros.carbs}
                fat={todayMacros.fat}
                targetProtein={targetMacros.protein}
                targetCarbs={targetMacros.carbs}
                targetFat={targetMacros.fat}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Log form */}
      <ProgressLogForm
        onSubmit={handleLogSubmit}
        currentWeight={profile?.weightKg}
        latestMeasurements={
          localLogs.length > 0
            ? {
                chestCm: localLogs[localLogs.length - 1].chestCm ?? null,
                waistCm: localLogs[localLogs.length - 1].waistCm ?? null,
                hipsCm: localLogs[localLogs.length - 1].hipsCm ?? null,
                armsCm: localLogs[localLogs.length - 1].armsCm ?? null,
                thighsCm: localLogs[localLogs.length - 1].thighsCm ?? null
              }
            : null
        }
      />

      {/* Recent logs table */}
      {localLogs.length > 0 && (
        <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 shadow-xs'>
          <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-4'>
            <ClipboardList size={16} className='text-primary' />
            <h2 className='text-sm font-bold text-foreground'>Recent Entries</h2>
          </div>
          <div className='space-y-3 max-h-[360px] overflow-y-auto pr-1 scrollbar-thin'>
            {[...localLogs]
              .toReversed()
              .slice(0, 10)
              .map((log) => (
                <div
                  key={log.id}
                  className='rounded-xl border border-border/30 bg-muted/15 px-4 py-3.5 space-y-2.5 transition-all hover:bg-muted/25'
                >
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-sm font-bold text-foreground'>
                        {new Date(log.loggedAt).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </p>
                      <div className='mt-1 flex flex-wrap gap-2 text-[10px] font-semibold text-muted-foreground/80'>
                        {log.sleepHours && (
                          <span className='inline-flex items-center gap-0.5'>
                            <CustomIcons.Sleep size={11} /> {log.sleepHours}h sleep
                          </span>
                        )}
                        {log.waterCups && (
                          <span className='inline-flex items-center gap-0.5'>
                            <CustomIcons.Water size={11} /> {log.waterCups} cups
                          </span>
                        )}
                        {log.energyLevel && (
                          <span className='inline-flex items-center gap-0.5'>
                            <CustomIcons.Lightning size={11} /> Energy {log.energyLevel}/5
                          </span>
                        )}
                      </div>
                    </div>
                    <div className='text-right'>
                      {log.weightKg && (
                        <p className='font-extrabold text-foreground text-sm tabular-nums'>
                          {log.weightKg} kg
                        </p>
                      )}
                      {log.bodyFatPct && (
                        <p className='text-[10px] font-bold text-muted-foreground mt-0.5 tabular-nums'>
                          {log.bodyFatPct}% BF
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Measurements row */}
                  {(log.chestCm || log.waistCm || log.hipsCm || log.armsCm || log.thighsCm) && (
                    <div className='flex flex-wrap gap-2 pt-2 border-t border-border/10'>
                      {log.chestCm && (
                        <span className='rounded-full bg-blue-500/10 text-blue-600 px-2.5 py-0.5 text-[9px] font-bold'>
                          Chest {log.chestCm}cm
                        </span>
                      )}
                      {log.waistCm && (
                        <span className='rounded-full bg-amber-500/10 text-amber-600 px-2.5 py-0.5 text-[9px] font-bold'>
                          Waist {log.waistCm}cm
                        </span>
                      )}
                      {log.hipsCm && (
                        <span className='rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 px-2.5 py-0.5 text-[9px] font-bold'>
                          Hips {log.hipsCm}cm
                        </span>
                      )}
                      {log.armsCm && (
                        <span className='rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[9px] font-bold'>
                          Arms {log.armsCm}cm
                        </span>
                      )}
                      {log.thighsCm && (
                        <span className='rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 px-2.5 py-0.5 text-[9px] font-bold'>
                          Thighs {log.thighsCm}cm
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
