'use client';

import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { TrendingUp } from 'lucide-react';

const defaultData = [
  { month: 'Jan', premium: 342, free: 245 },
  { month: 'Feb', premium: 876, free: 654 },
  { month: 'Mar', premium: 512, free: 387 },
  { month: 'Apr', premium: 629, free: 521 },
  { month: 'May', premium: 458, free: 412 },
  { month: 'Jun', premium: 781, free: 598 },
  { month: 'Jul', premium: 394, free: 312 },
  { month: 'Aug', premium: 925, free: 743 },
  { month: 'Sep', premium: 647, free: 489 },
  { month: 'Oct', premium: 532, free: 476 },
  { month: 'Nov', premium: 803, free: 687 },
  { month: 'Dec', premium: 271, free: 198 }
];

const chartConfig = {
  premium: { label: 'Premium', color: 'var(--chart-1)' },
  free: { label: 'Free', color: 'var(--chart-2)' }
} satisfies ChartConfig;

export function AreaGraph({
  data = defaultData,
  title = 'Monthly Activity Growth',
  subTitle = 'Historical signup activity',
  timeframeLabel = '1 Year'
}: {
  data?: { month: string; premium: number; free: number }[];
  title?: string;
  subTitle?: string;
  timeframeLabel?: string;
}) {
  const total = data.reduce((s, d) => s + d.premium + d.free, 0);
  const latestMonth = data[data.length - 1];
  const prevMonth = data[data.length - 2];
  const delta = prevMonth
    ? ((latestMonth.premium + latestMonth.free - (prevMonth.premium + prevMonth.free)) /
        Math.max(prevMonth.premium + prevMonth.free, 1)) *
      100
    : 0;
  const isUp = delta >= 0;

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden'>
      {/* Header */}
      <div className='px-5 pt-5 pb-3 flex items-start justify-between gap-4'>
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60'>
            {subTitle}
          </p>
          <h3 className='text-base font-bold text-foreground mt-0.5'>{title}</h3>
        </div>
        <div
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${isUp ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}
        >
          <TrendingUp size={11} className={isUp ? '' : 'rotate-180'} />
          {isUp ? '+' : ''}
          {delta.toFixed(1)}%
        </div>
      </div>

      {/* Legend pills */}
      <div className='px-5 pb-3 flex items-center gap-3'>
        {Object.entries(chartConfig).map(([key, cfg]) => (
          <div key={key} className='flex items-center gap-1.5'>
            <span className='w-2 h-2 rounded-full' style={{ background: cfg.color }} />
            <span className='text-[11px] text-muted-foreground/70 font-medium'>{cfg.label}</span>
          </div>
        ))}
        <span className='ml-auto text-[11px] text-muted-foreground/50 font-medium tabular-nums flex items-center gap-1'>
          <span>{timeframeLabel}</span>
          <span>·</span>
          <span>{total.toLocaleString()} total</span>
        </span>
      </div>

      {/* Chart */}
      <div className='px-2 pb-4'>
        <ChartContainer config={chartConfig} className='h-[180px] w-full'>
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id='gradPremium' x1='0' y1='0' x2='0' y2='1'>
                <stop offset='5%' stopColor='var(--chart-1)' stopOpacity={0.35} />
                <stop offset='95%' stopColor='var(--chart-1)' stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id='gradFree' x1='0' y1='0' x2='0' y2='1'>
                <stop offset='5%' stopColor='var(--chart-2)' stopOpacity={0.25} />
                <stop offset='95%' stopColor='var(--chart-2)' stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke='hsl(var(--border))'
              strokeOpacity={0.4}
              strokeDasharray='3 6'
            />
            <XAxis
              dataKey='month'
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              tickFormatter={(v) => v.slice(0, 3)}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', opacity: 0.6 }}
              tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
            />
            <ChartTooltip
              cursor={{ stroke: 'hsl(var(--border))', strokeWidth: 1 }}
              content={<ChartTooltipContent />}
            />
            <Area
              dataKey='free'
              type='monotone'
              fill='url(#gradFree)'
              stroke='var(--chart-2)'
              strokeWidth={1.5}
              stackId='a'
            />
            <Area
              dataKey='premium'
              type='monotone'
              fill='url(#gradPremium)'
              stroke='var(--chart-1)'
              strokeWidth={2}
              stackId='a'
            />
          </AreaChart>
        </ChartContainer>
      </div>
    </div>
  );
}
