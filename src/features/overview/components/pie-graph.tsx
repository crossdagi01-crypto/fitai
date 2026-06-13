'use client';

import { Label, Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { Target } from 'lucide-react';

const defaultData = [
  { goal: 'Muscle Gain', count: 0, fill: 'var(--chart-1)' },
  { goal: 'Weight Loss', count: 0, fill: 'var(--chart-2)' },
  { goal: 'Healthy / Fit', count: 0, fill: 'var(--chart-3)' },
  { goal: 'Weight Gain', count: 0, fill: 'var(--chart-4)' }
];

const chartConfig = {
  count: { label: 'Clients' },
  muscle_gain: { label: 'Muscle Gain', color: 'var(--chart-1)' },
  weight_loss: { label: 'Weight Loss', color: 'var(--chart-2)' },
  healthy: { label: 'Healthy / Fit', color: 'var(--chart-3)' },
  weight_gain: { label: 'Weight Gain', color: 'var(--chart-4)' }
} satisfies ChartConfig;

export function PieGraph({
  data = defaultData,
  totalUsers
}: {
  data?: { goal: string; count: number; fill: string }[];
  totalUsers?: number;
}) {
  const profileTotal = data.reduce((sum, item) => sum + item.count, 0);
  const total = totalUsers ?? profileTotal;

  // Map database categories to dynamic display keys
  const getGoalColor = (goal: string) => {
    const clean = goal.toLowerCase();
    if (clean.includes('muscle')) return 'var(--chart-1)';
    if (clean.includes('loss')) return 'var(--chart-2)';
    if (clean.includes('healthy') || clean.includes('fit')) return 'var(--chart-3)';
    return 'var(--chart-4)';
  };

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden h-full flex flex-col justify-between'>
      {/* Header */}
      <div className='px-5 pt-5 pb-3 flex items-start justify-between gap-4'>
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60'>
            Target Breakdown
          </p>
          <h3 className='text-base font-bold text-foreground mt-0.5'>Goal Distribution</h3>
        </div>
        <div className='flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-emerald-500/10 text-emerald-400'>
          <Target size={11} />
          <span>Active</span>
        </div>
      </div>

      <div className='flex-1 flex flex-col sm:flex-row items-center justify-center p-4 gap-4'>
        {/* Chart Container */}
        <div className='relative w-[160px] h-[160px]'>
          <ChartContainer
            config={chartConfig}
            className='w-full h-full aspect-square [&_.recharts-text]:fill-foreground'
          >
            <PieChart>
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
              <Pie
                data={data}
                dataKey='count'
                nameKey='goal'
                innerRadius={55}
                outerRadius={75}
                paddingAngle={3}
                stroke='transparent'
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getGoalColor(entry.goal)} />
                ))}
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                      return (
                        <text
                          x={viewBox.cx}
                          y={viewBox.cy}
                          textAnchor='middle'
                          dominantBaseline='middle'
                        >
                          <tspan
                            x={viewBox.cx}
                            y={viewBox.cy}
                            className='fill-foreground text-xl font-extrabold tracking-tight'
                          >
                            {total}
                          </tspan>
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy || 0) + 16}
                            className='fill-muted-foreground text-[10px] font-medium uppercase tracking-wider'
                          >
                            Clients
                          </tspan>
                        </text>
                      );
                    }
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
        </div>

        {/* Custom Legend details for beautiful mobile look */}
        <div className='flex-1 flex flex-col gap-2 w-full sm:w-auto'>
          {data.map((item, idx) => {
            const pct = total > 0 ? ((item.count / total) * 100).toFixed(0) : '0';
            return (
              <div
                key={idx}
                className='flex items-center justify-between gap-3 text-xs border-b border-border/10 pb-1.5 last:border-0 last:pb-0'
              >
                <div className='flex items-center gap-2 min-w-0'>
                  <span
                    className='w-2.5 h-2.5 rounded-full shrink-0'
                    style={{ background: getGoalColor(item.goal) }}
                  />
                  <span className='text-muted-foreground font-medium truncate'>{item.goal}</span>
                </div>
                <div className='flex items-center gap-1.5 shrink-0'>
                  <span className='font-bold text-foreground tabular-nums'>{item.count}</span>
                  <span className='text-[10px] font-semibold text-muted-foreground/60 tabular-nums'>
                    ({pct}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
