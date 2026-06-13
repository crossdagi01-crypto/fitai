'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { CopyButton } from './copy-button';
import { PartnerReferralsTable } from './partner-referrals-table';
import { partnerDashboardQueryOptions } from '../api/queries';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { CustomIcons } from '@/components/custom-icons';

import { PartnerQrCode } from '@/components/partner/qr-code';
import { MarketingCopyGenerator } from '@/components/partner/marketing-copy-generator';
import { ReferralAssetGenerator } from './referral-asset-generator';

const TIER_ICONS = {
  BRONZE: {
    Icon: CustomIcons.TierBronze,
    rate: '15%',
    gradient: 'from-amber-700/20 to-amber-900/10'
  },
  SILVER: {
    Icon: CustomIcons.TierSilver,
    rate: '20%',
    gradient: 'from-slate-400/20 to-slate-600/10'
  },
  GOLD: { Icon: CustomIcons.TierGold, rate: '25%', gradient: 'from-yellow-500/20 to-amber-500/10' },
  PLATINUM: {
    Icon: CustomIcons.TierPlatinum,
    rate: '30%',
    gradient: 'from-[#4F8EF7]/20 to-[#7B5EA7]/10'
  }
};

const CustomTooltip = ({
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
      <div className='rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-sm border-border/80'>
        <p className='text-xs text-muted-foreground'>{label}</p>
        <p className='text-base font-bold text-green-600 dark:text-green-400'>
          ${payload[0].value.toFixed(2)}
        </p>
      </div>
    );
  }
  return null;
};

export function PartnerDashboardClient() {
  const { data } = useSuspenseQuery(partnerDashboardQueryOptions());

  const tier = TIER_ICONS[data.tier] ?? TIER_ICONS.BRONZE;

  const stats = [
    {
      Icon: CustomIcons.People,
      label: 'Total Referrals',
      value: data.totalReferrals,
      desc: `${data.nextTierReferralsNeeded} needed for next tier`
    },
    {
      Icon: Icons.circleCheck,
      label: 'Active Clients',
      value: data.activeClients,
      desc: 'Subscribed clients'
    },
    {
      Icon: CustomIcons.Finance,
      label: 'Total Earned',
      value: `$${data.totalEarned.toFixed(2)}`,
      desc: 'Lifetime commission'
    },
    {
      Icon: CustomIcons.Pending,
      label: 'Pending Payout',
      value: `$${data.pendingPayout.toFixed(2)}`,
      desc: 'Paid monthly'
    }
  ];

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
        <div>
          <h1 className='text-3xl font-black tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text'>
            Partner Hub
          </h1>
          <p className='text-sm text-muted-foreground mt-1'>
            {<tier.Icon size={18} />}{' '}
            <span className='font-semibold text-foreground'>{data.tier} tier</span> · {tier.rate}{' '}
            commission rate
          </p>
        </div>
        <div className='flex gap-2'>
          <Link href='/dashboard/partner/payouts'>
            <Button
              variant='outline'
              className='rounded-xl border-border/80 hover:bg-muted/40 gap-1.5'
            >
              <Icons.billing className='w-4 h-4' />
              Manage Payouts
            </Button>
          </Link>
        </div>
      </div>

      {/* Referral link and Tier Info */}
      <div className='grid gap-4 md:grid-cols-3'>
        <Card className='md:col-span-2 bg-gradient-to-r from-[#4F8EF7]/5 to-[#7B5EA7]/5 border-[#4F8EF7]/20 relative overflow-hidden backdrop-blur-md'>
          <div className='absolute right-0 bottom-0 top-0 w-24 bg-gradient-to-l from-[#4F8EF7]/10 to-transparent pointer-events-none' />
          <CardContent className='p-5'>
            <p className='text-xs font-bold uppercase tracking-wider text-[#4F8EF7] mb-2'>
              Your Unique Referral Link
            </p>
            <div className='flex items-center gap-2'>
              <code className='flex-1 rounded-xl border bg-background/50 px-3.5 py-2.5 text-sm font-mono text-[#4F8EF7] truncate border-border/60'>
                {typeof window !== 'undefined'
                  ? window.location.origin
                  : 'https://fitness.gnexuset.com'}
                /ref/{data.referralCode}
              </code>
              <CopyButton
                value={`${typeof window !== 'undefined' ? window.location.origin : 'https://fitness.gnexuset.com'}/ref/${data.referralCode}`}
              />
            </div>
            <p className='text-[11px] text-muted-foreground mt-2'>
              Share this link with clients. They get access, you get ongoing monthly commissions.
            </p>
          </CardContent>
        </Card>

        <Card
          className={`bg-gradient-to-br ${tier.gradient} border-border/60 backdrop-blur-md flex flex-col justify-between`}
        >
          <CardContent className='p-5 flex flex-col justify-between h-full'>
            <div>
              <div className='flex items-center justify-between'>
                <span className='text-xs font-bold text-muted-foreground uppercase tracking-wider'>
                  Current Tier
                </span>
                <tier.Icon size={22} />
              </div>
              <p className='text-2xl font-black mt-1'>{data.tier}</p>
            </div>
            <div className='mt-4 pt-2 border-t border-border/20'>
              <p className='text-xs text-muted-foreground'>
                {data.nextTierReferralsNeeded > 0
                  ? `Refer ${data.nextTierReferralsNeeded} more active client${data.nextTierReferralsNeeded > 1 ? 's' : ''} to level up.`
                  : 'You have reached the top tier!'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* QR Code and AI Marketing Copy Assistant */}
      <div className='grid gap-4 md:grid-cols-3'>
        <div className='md:col-span-2'>
          <MarketingCopyGenerator />
        </div>
        <div className='md:col-span-1'>
          <PartnerQrCode referralCode={data.referralCode} />
        </div>
      </div>

      {/* Custom Graphic Banners Asset Generator */}
      <ReferralAssetGenerator referralCode={data.referralCode} />

      {/* Stats Grid */}
      <div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
        {stats.map((stat, i) => {
          const StatIcon = stat.Icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className='hover:border-border/80 transition-colors bg-card/40 backdrop-blur-md shadow-xs'>
                <CardContent className='p-4'>
                  <div className='text-[#4F8EF7] mb-1.5'>
                    <StatIcon size={24} />
                  </div>
                  <div className='text-2xl font-black tracking-tight'>{stat.value}</div>
                  <div className='text-xs font-semibold text-foreground/80 mt-1'>{stat.label}</div>
                  <div className='text-[10px] text-muted-foreground mt-0.5'>{stat.desc}</div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Analytics and Commissions */}
      <div className='grid gap-6 lg:grid-cols-3'>
        {/* Earnings Chart */}
        <Card className='lg:col-span-2 bg-card/30 backdrop-blur-md border border-border/60 shadow-xl overflow-hidden'>
          <CardHeader className='pb-3 border-b border-border/40'>
            <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
              <CustomIcons.Growth size={16} /> Earnings Timeline (Last 6 Months)
            </CardTitle>
          </CardHeader>
          <CardContent className='pt-5'>
            {data.earningsTimeline.length === 0 ? (
              <div className='flex h-[220px] items-center justify-center'>
                <p className='text-sm text-muted-foreground'>No commissions recorded yet</p>
              </div>
            ) : (
              <ResponsiveContainer width='100%' height={220}>
                <AreaChart
                  data={data.earningsTimeline}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id='earningsGradient' x1='0' y1='0' x2='0' y2='1'>
                      <stop offset='5%' stopColor='#7B5EA7' stopOpacity={0.3} />
                      <stop offset='95%' stopColor='#7B5EA7' stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray='3 3'
                    stroke='hsl(var(--border))'
                    vertical={false}
                  />
                  <XAxis
                    dataKey='month'
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type='monotone'
                    dataKey='amount'
                    stroke='#7B5EA7'
                    strokeWidth={2.5}
                    fill='url(#earningsGradient)'
                    dot={{ fill: '#7B5EA7', r: 3.5, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#7B5EA7', strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Commission History Log */}
        <Card className='bg-card/30 backdrop-blur-md border border-border/60 shadow-xl overflow-hidden'>
          <CardHeader className='pb-3 border-b border-border/40'>
            <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
              <CustomIcons.Finance size={16} /> Recent Commissions
            </CardTitle>
          </CardHeader>
          <CardContent className='p-0'>
            {data.commissions.length === 0 ? (
              <div className='flex h-56 items-center justify-center'>
                <p className='text-sm text-muted-foreground'>No commissions yet</p>
              </div>
            ) : (
              <div className='divide-y divide-border/30 max-h-[240px] overflow-y-auto pr-1'>
                {data.commissions.map((c) => (
                  <div
                    key={c.id}
                    className='flex items-center justify-between px-4 py-3 hover:bg-muted/15 transition-colors'
                  >
                    <div className='min-w-0'>
                      <p className='text-xs font-semibold truncate'>{c.referralName}</p>
                      <p className='text-[10px] text-muted-foreground mt-0.5 flex items-center'>
                        {c.month} <span className='mx-1'>·</span>{' '}
                        {c.status === 'PAID' ? (
                          <>
                            <CustomIcons.Status.Active size={8} className='mr-1' /> Paid
                          </>
                        ) : (
                          <>
                            <CustomIcons.Pending size={12} className='mr-1' /> Pending
                          </>
                        )}
                      </p>
                    </div>
                    <div className='text-right shrink-0'>
                      <p
                        className={`text-xs font-bold ${c.status === 'PAID' ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'}`}
                      >
                        +${c.amount.toFixed(2)}
                      </p>
                      {c.clientAmount && (
                        <p className='text-[9px] text-muted-foreground/60'>
                          from ${c.clientAmount.toFixed(2)} client fee
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Referrals table */}
      <PartnerReferralsTable referrals={data.referrals} />
    </div>
  );
}
