'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';

interface Client {
  id: string;
  name: string;
  email: string;
  plan: string;
  role: string;
  goal: string | null;
  onboardingComplete: boolean;
  currentStreak: number;
  totalWorkouts: number;
  lastWorkoutAt: string | null;
  createdAt: string;
}

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  ESSENTIAL: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  PRO: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  ELITE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
};

const GOAL_THEMES: Record<string, { label: string; dot: React.ComponentType<any> }> = {
  HEALTHY: { label: 'Healthy', dot: CustomIcons.Status.Active },
  MUSCLE_GAIN: { label: 'Muscle Gain', dot: CustomIcons.Status.Info },
  WEIGHT_LOSS: { label: 'Weight Loss', dot: CustomIcons.Status.Orange },
  WEIGHT_GAIN: { label: 'Weight Gain', dot: CustomIcons.Status.Purple }
};

const GOAL_OPTIONS = ['ALL', 'HEALTHY', 'MUSCLE_GAIN', 'WEIGHT_LOSS', 'WEIGHT_GAIN'];
const PLAN_OPTIONS = ['ALL', 'FREE', 'ESSENTIAL', 'PRO', 'ELITE'];

export function AdminClientManagement({ clients }: { clients: Client[] }) {
  const [search, setSearch] = useState('');
  const [goalFilter, setGoalFilter] = useState('ALL');
  const [planFilter, setPlanFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'createdAt' | 'name' | 'totalWorkouts'>('createdAt');

  const filtered = clients
    .filter((c) => {
      const matchSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.email.toLowerCase().includes(search.toLowerCase());
      const matchGoal = goalFilter === 'ALL' || c.goal === goalFilter;
      const matchPlan = planFilter === 'ALL' || c.plan === planFilter;
      return matchSearch && matchGoal && matchPlan;
    })
    .toSorted((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'totalWorkouts') return b.totalWorkouts - a.totalWorkouts;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const downloadCsv = () => {
    const rows = [
      ['Name', 'Email', 'Plan', 'Goal', 'Onboarded', 'Total Workouts', 'Current Streak', 'Joined'],
      ...filtered.map((c) => [
        c.name,
        c.email,
        c.plan,
        c.goal ?? '-',
        c.onboardingComplete ? 'Yes' : 'No',
        c.totalWorkouts.toString(),
        c.currentStreak.toString(),
        new Date(c.createdAt).toLocaleDateString()
      ])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'fitlife-clients.csv';
    a.click();
  };

  return (
    <div className='space-y-4'>
      {/* Controls row */}
      <div className='flex flex-wrap items-center gap-3'>
        <div className='relative flex-1 min-w-[200px] max-w-sm'>
          <Icons.search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search by name or email...'
            className='pl-9 h-10 rounded-xl'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={goalFilter}
          onChange={(e) => setGoalFilter(e.target.value)}
          className='h-10 rounded-xl border bg-card px-3 text-sm text-foreground'
        >
          {GOAL_OPTIONS.map((g) => (
            <option key={g} value={g}>
              {g === 'ALL' ? 'All Goals' : (GOAL_THEMES[g]?.label ?? g)}
            </option>
          ))}
        </select>

        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className='h-10 rounded-xl border bg-card px-3 text-sm text-foreground'
        >
          {PLAN_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p === 'ALL' ? 'All Plans' : p}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className='h-10 rounded-xl border bg-card px-3 text-sm text-foreground'
        >
          <option value='createdAt'>Sort: Newest</option>
          <option value='name'>Sort: Name A–Z</option>
          <option value='totalWorkouts'>Sort: Most Active</option>
        </select>

        <Button variant='outline' size='sm' className='rounded-xl gap-1.5' onClick={downloadCsv}>
          Export CSV
        </Button>
      </div>

      <div className='text-xs text-muted-foreground'>
        Showing {filtered.length} of {clients.length} clients
      </div>

      {/* Client list */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm flex items-center justify-between font-semibold'>
            <span className='flex items-center gap-1.5'>
              <CustomIcons.People size={16} /> Clients
            </span>
            <Badge variant='secondary'>{filtered.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-0'>
          <div className='divide-y'>
            {filtered.length === 0 ? (
              <div className='flex h-32 items-center justify-center text-sm text-muted-foreground'>
                No clients match your filters
              </div>
            ) : (
              filtered.map((client) => (
                <div
                  key={client.id}
                  className='flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors'
                >
                  <div className='flex items-center gap-3 min-w-0'>
                    <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-xs font-bold text-white'>
                      {client.name.charAt(0).toUpperCase()}
                    </div>
                    <div className='min-w-0'>
                      <p className='text-sm font-semibold truncate'>{client.name}</p>
                      <p className='text-xs text-muted-foreground truncate'>{client.email}</p>
                      <div className='flex items-center gap-2 mt-1 flex-wrap'>
                        {client.goal &&
                          (() => {
                            const theme = GOAL_THEMES[client.goal];
                            if (!theme) return null;
                            const DotComp = theme.dot;
                            return (
                              <span className='text-[10px] text-muted-foreground/70 flex items-center gap-1 bg-muted/40 px-1.5 py-0.5 rounded-sm border border-border/20'>
                                <DotComp size={6} className='animate-none' /> {theme.label}
                              </span>
                            );
                          })()}
                        <span className='text-[10px] text-muted-foreground/70 flex items-center gap-1 bg-muted/40 px-1.5 py-0.5 rounded-sm border border-border/20'>
                          {client.totalWorkouts} workouts
                        </span>
                        {client.currentStreak > 0 && (
                          <span className='text-[10px] text-muted-foreground/70 flex items-center gap-1 bg-muted/40 px-1.5 py-0.5 rounded-sm border border-border/20'>
                            <CustomIcons.StreakFlame size={10} className='animate-none' />{' '}
                            {client.currentStreak} streak
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className='flex items-center gap-2 shrink-0'>
                    {client.role !== 'CLIENT' && (
                      <Badge
                        variant='outline'
                        className='text-[10px] uppercase font-bold border-indigo-500/30 text-indigo-400 bg-indigo-500/5'
                      >
                        {client.role}
                      </Badge>
                    )}
                    <Badge className={PLAN_COLORS[client.plan] ?? ''}>{client.plan}</Badge>
                    {client.onboardingComplete ? (
                      <span className='text-[10px] text-green-600 flex items-center gap-1'>
                        <CustomIcons.Status.Active size={6} className='animate-none' /> Onboarded
                      </span>
                    ) : (
                      <span className='text-[10px] text-amber-600 flex items-center gap-1'>
                        <CustomIcons.Status.Pending size={6} /> Onboarding
                      </span>
                    )}
                    <span className='text-[10px] text-muted-foreground hidden sm:block'>
                      {new Date(client.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
