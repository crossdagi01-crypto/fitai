'use client';

import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';
import { toast } from 'sonner';
import { partnerReferralDetailQueryOptions } from '../api/queries';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface Props {
  referralId: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  ACTIVE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  CHURNED: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
};

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  ESSENTIAL: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  PRO: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  ELITE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
};

const ChartTooltip = ({
  active,
  payload,
  label
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) => {
  if (active && payload?.length) {
    return (
      <div className='rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-sm border-border/80 text-xs'>
        <p className='text-muted-foreground'>{label}</p>
        <p className='text-sm font-bold text-[#4F8EF7]'>
          ${payload[0].value.toFixed(2)} commission
        </p>
      </div>
    );
  }
  return null;
};

export function ReferralDetailClient({ referralId }: Props) {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(partnerReferralDetailQueryOptions(referralId));
  const [isPending, startTransition] = useTransition();

  const handleToggleConsent = () => {
    startTransition(async () => {
      try {
        const res = await fetch(`/api/partner/referrals/${referralId}`, {
          method: 'POST'
        });
        const result = await res.json();
        if (res.ok) {
          queryClient.invalidateQueries({ queryKey: ['partner'] });
          toast.success(
            result.shareProgressConsent
              ? 'Consent granted! You can now view detailed client tracking metrics.'
              : 'Consent revoked. Client tracking details have been restricted.'
          );
        } else {
          toast.error(result.error || 'Failed to update consent settings.');
        }
      } catch (err) {
        console.error(err);
        toast.error('Error toggling client consent.');
      }
    });
  };

  return (
    <div className='space-y-6'>
      {/* Back button & Title */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
        <div className='flex items-center gap-3'>
          <Link href='/dashboard/partner'>
            <Button variant='outline' size='icon' className='h-9 w-9 rounded-xl'>
              <Icons.chevronLeft className='h-5 w-5' />
            </Button>
          </Link>
          <div>
            <h1 className='text-2xl font-black tracking-tight flex items-center gap-2'>
              {data.userName}
              <Badge className={STATUS_COLORS[data.status] ?? ''}>{data.status}</Badge>
            </h1>
            <p className='text-xs text-muted-foreground mt-0.5'>{data.userEmail}</p>
          </div>
        </div>

        <div className='flex gap-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={handleToggleConsent}
            disabled={isPending}
            className='rounded-xl border-[#4F8EF7]/30 hover:bg-[#4F8EF7]/5 text-[#4F8EF7]'
          >
            {isPending ? (
              <span className='h-3 w-3 animate-spin rounded-full border border-current border-t-transparent' />
            ) : data.shareProgressConsent ? (
              <span className='flex items-center'>
                <CustomIcons.Lock size={14} className='mr-1.5' /> Lock Progress Data
              </span>
            ) : (
              <span className='flex items-center'>
                <CustomIcons.Key size={14} className='mr-1.5' /> Grant Progress Consent
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Main Referral Info Grid */}
      <div className='grid gap-4 md:grid-cols-3'>
        {/* Core Stats Card */}
        <Card className='bg-card/45 border-border/60 backdrop-blur-md'>
          <CardHeader className='pb-3 border-b border-border/20'>
            <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
              Referred Client Info
            </CardTitle>
          </CardHeader>
          <CardContent className='pt-4 space-y-3.5'>
            <div className='flex justify-between items-center text-sm'>
              <span className='text-muted-foreground'>Membership Plan</span>
              <Badge className={PLAN_COLORS[data.userPlan] ?? ''}>{data.userPlan}</Badge>
            </div>
            <div className='flex justify-between items-center text-sm'>
              <span className='text-muted-foreground'>Joined Date</span>
              <span className='font-semibold'>
                {new Date(data.userJoinedAt).toLocaleDateString()}
              </span>
            </div>
            <div className='flex justify-between items-center text-sm'>
              <span className='text-muted-foreground'>Last Active</span>
              <span className='font-semibold'>
                {data.lastActiveAt ? new Date(data.lastActiveAt).toLocaleDateString() : 'N/A'}
              </span>
            </div>
            {data.churnedAt && (
              <div className='flex justify-between items-center text-sm text-red-500'>
                <span>Churned Date</span>
                <span className='font-semibold'>
                  {new Date(data.churnedAt).toLocaleDateString()}
                </span>
              </div>
            )}
            <div className='pt-3 border-t border-border/20 flex justify-between items-end'>
              <div>
                <p className='text-[10px] text-muted-foreground font-semibold uppercase tracking-wider'>
                  Client Value (LTV)
                </p>
                <p className='text-2xl font-black text-foreground mt-0.5'>${data.ltv.toFixed(2)}</p>
              </div>
              <div className='text-right'>
                <p className='text-[10px] text-[#4F8EF7] font-semibold uppercase tracking-wider'>
                  Engagement Score
                </p>
                <div className='flex items-center gap-1 mt-0.5 justify-end'>
                  <Icons.activity className='w-4 h-4 text-[#4F8EF7]' />
                  <span className='text-lg font-bold'>{data.engagementScore}/100</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Revenue contribution graph */}
        <Card className='md:col-span-2 bg-card/45 border-border/60 backdrop-blur-md overflow-hidden'>
          <CardHeader className='pb-3 border-b border-border/20'>
            <CardTitle className='text-xs font-bold uppercase tracking-wider text-[#7B5EA7]'>
              Commission Contributions
            </CardTitle>
          </CardHeader>
          <CardContent className='pt-4'>
            {data.earningsTimeline.length === 0 ? (
              <div className='flex h-40 items-center justify-center text-sm text-muted-foreground'>
                No subscription commissions recorded yet
              </div>
            ) : (
              <ResponsiveContainer width='100%' height={160}>
                <AreaChart
                  data={data.earningsTimeline}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id='referralEarningsGradient' x1='0' y1='0' x2='0' y2='1'>
                      <stop offset='5%' stopColor='#4F8EF7' stopOpacity={0.25} />
                      <stop offset='95%' stopColor='#4F8EF7' stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray='3 3'
                    stroke='hsl(var(--border))'
                    vertical={false}
                  />
                  <XAxis
                    dataKey='month'
                    tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type='monotone'
                    dataKey='amount'
                    stroke='#4F8EF7'
                    strokeWidth={2}
                    fill='url(#referralEarningsGradient)'
                    dot={{ fill: '#4F8EF7', r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#4F8EF7', strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Progress tracking section */}
      <div>
        <h2 className='text-lg font-black tracking-tight mb-3'>Client Progress Tracking</h2>

        {data.shareProgressConsent ? (
          <div className='grid gap-6 md:grid-cols-2'>
            {/* Workouts section */}
            <Card className='bg-card/30 backdrop-blur-md border border-border/60 shadow-md'>
              <CardHeader className='pb-3 border-b border-border/20 flex flex-row items-center justify-between'>
                <div>
                  <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
                    <CustomIcons.Strength size={16} /> Recent Workouts
                  </CardTitle>
                  <CardDescription className='text-[10px] mt-0.5'>
                    Last 10 sessions logged by user
                  </CardDescription>
                </div>
                <div className='text-right shrink-0'>
                  <Badge className='bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'>
                    <span className='flex items-center gap-1'>
                      <CustomIcons.StreakFlame size={12} /> Streak: {data.anonymizedWorkoutStreak}{' '}
                      days
                    </span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className='p-0'>
                {data.workouts.length === 0 ? (
                  <div className='flex h-48 items-center justify-center text-sm text-muted-foreground'>
                    No workouts logged in the system.
                  </div>
                ) : (
                  <div className='divide-y divide-border/20 max-h-72 overflow-y-auto pr-1'>
                    {data.workouts.map((w) => (
                      <div
                        key={w.id}
                        className='flex items-center justify-between px-4 py-3 hover:bg-muted/10 transition-colors'
                      >
                        <div>
                          <p className='text-xs font-semibold'>{w.sessionType}</p>
                          <p className='text-[10px] text-muted-foreground mt-0.5'>
                            {w.completedAt
                              ? new Date(w.completedAt).toLocaleDateString()
                              : 'Pending'}
                          </p>
                        </div>
                        <div className='text-right'>
                          <Badge className='text-[9px] scale-90 bg-muted'>{w.status}</Badge>
                          <p className='text-[10px] text-muted-foreground mt-0.5'>
                            {w.durationMin} mins
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Progress Logs section */}
            <Card className='bg-card/30 backdrop-blur-md border border-border/60 shadow-md'>
              <CardHeader className='pb-3 border-b border-border/20 flex flex-row items-center justify-between'>
                <div>
                  <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
                    <CustomIcons.Report size={16} /> Health & Biometrics
                  </CardTitle>
                  <CardDescription className='text-[10px] mt-0.5'>
                    Recent scale and energy tracking logs
                  </CardDescription>
                </div>
                {data.anonymizedWeightDelta !== null && (
                  <div className='text-right shrink-0'>
                    <Badge
                      className={
                        data.anonymizedWeightDelta < 0
                          ? 'bg-green-100 text-green-800 dark:bg-green-950/20 dark:text-green-300'
                          : 'bg-muted'
                      }
                    >
                      Weight Delta: {data.anonymizedWeightDelta > 0 ? '+' : ''}
                      {data.anonymizedWeightDelta} kg
                    </Badge>
                  </div>
                )}
              </CardHeader>
              <CardContent className='p-0'>
                {data.logs.length === 0 ? (
                  <div className='flex h-48 items-center justify-center text-sm text-muted-foreground'>
                    No progress metrics logged in the system.
                  </div>
                ) : (
                  <div className='divide-y divide-border/20 max-h-72 overflow-y-auto pr-1'>
                    {data.logs.map((l) => (
                      <div
                        key={l.id}
                        className='flex items-center justify-between px-4 py-3 hover:bg-muted/10 transition-colors'
                      >
                        <div>
                          <p className='text-xs font-semibold'>
                            {l.weightKg ? `${l.weightKg.toFixed(1)} kg` : 'No weight logged'}
                          </p>
                          <p className='text-[10px] text-muted-foreground mt-0.5'>
                            {new Date(l.loggedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className='text-right space-y-1'>
                          {l.steps && (
                            <span className='text-[10px] bg-muted px-1.5 py-0.5 rounded-sm flex items-center gap-1'>
                              <CustomIcons.Walk size={10} /> {l.steps.toLocaleString()} steps
                            </span>
                          )}
                          {l.energyLevel && (
                            <span className='text-[9px] text-muted-foreground flex items-center gap-1'>
                              <CustomIcons.Lightning size={10} /> Energy: {l.energyLevel}/10
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Frosted-glass locked state */
          <Card className='relative overflow-hidden bg-card/10 border-dashed border-border/80 py-12 px-6 backdrop-blur-lg flex flex-col items-center justify-center text-center gap-4 min-h-[300px]'>
            <div className='absolute inset-0 bg-radial-gradient from-background/50 to-transparent pointer-events-none' />
            <div className='relative z-10 flex flex-col items-center gap-3'>
              <div className='h-14 w-14 rounded-full bg-amber-500/10 flex items-center justify-center text-2xl border border-amber-500/20 text-amber-500'>
                <CustomIcons.Lock size={24} />
              </div>
              <h3 className='text-lg font-bold'>Detailed Progress Data Restricted</h3>
              <p className='text-sm text-muted-foreground max-w-sm'>
                Detailed workout sheets and biometric weight logs are locked. The client has not
                consented to sharing their progress metrics.
              </p>
              <Button
                variant='default'
                size='sm'
                onClick={handleToggleConsent}
                disabled={isPending}
                className='mt-2 rounded-xl bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white hover:scale-102 transition-transform'
              >
                {isPending ? (
                  <span className='h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent' />
                ) : (
                  'Request Progress Consent'
                )}
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
