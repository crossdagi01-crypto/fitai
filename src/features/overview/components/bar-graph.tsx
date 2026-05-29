'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { Calendar } from 'lucide-react';

const defaultData = [
  { month: 'Jan', premium: 186, free: 80 },
  { month: 'Feb', premium: 305, free: 200 },
  { month: 'Mar', premium: 237, free: 120 },
  { month: 'Apr', premium: 73, free: 190 },
  { month: 'May', premium: 209, free: 130 },
  { month: 'Jun', premium: 214, free: 140 }
];

const chartConfig = {
  premium: { label: 'Premium', color: 'var(--chart-1)' },
  free: { label: 'Free', color: 'var(--chart-2)' }
} satisfies ChartConfig;

export function BarGraph({
  data = defaultData,
  title = 'Client Signups',
  subTitle = 'Last 6 months breakdown',
  timeframeLabel = 'Bi-Annual'
}: {
  data?: { month: string; premium: number; free: number }[];
  title?: string;
  subTitle?: string;
  timeframeLabel?: string;
}) {
  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden h-full flex flex-col justify-between'>
      {/* Header */}
      <div className='px-5 pt-5 pb-3 flex items-start justify-between gap-4'>
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60'>
            {subTitle}
          </p>
          <h3 className='text-base font-bold text-foreground mt-0.5'>{title}</h3>
        </div>
        <div className='flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-primary/5 text-primary border border-primary/10'>
          <Calendar size={11} />
          <span>{timeframeLabel}</span>
        </div>
      </div>

      {/* Legend & Summary */}
      <div className='px-5 pb-3 flex items-center gap-3'>
        {Object.entries(chartConfig).map(([key, cfg]) => (
          <div key={key} className='flex items-center gap-1.5'>
            <span className='w-2 h-2 rounded-sm' style={{ background: cfg.color }} />
            <span className='text-[11px] text-muted-foreground/70 font-medium'>{cfg.label}</span>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className='px-2 pb-4 flex-1 flex items-end'>
        <ChartContainer config={chartConfig} className='h-[200px] w-full'>
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
            barGap={5}
            barSize={10}
          >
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
            />
            <ChartTooltip
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.15 }}
              content={<ChartTooltipContent indicator='dot' />}
            />
            <Bar dataKey='premium' fill='var(--chart-1)' radius={[4, 4, 0, 0]} />
            <Bar dataKey='free' fill='var(--chart-2)' radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  );
}
