'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  AreaChart
} from 'recharts';
import { format } from 'date-fns';

interface DataPoint {
  date: string;
  weightKg: number | null;
}

interface Props {
  data: DataPoint[];
  targetWeight?: number | null;
  startWeight?: number | null;
}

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
      <div className='rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-sm'>
        <p className='text-xs text-muted-foreground'>{label}</p>
        <p className='text-lg font-bold'>{payload[0].value.toFixed(1)} kg</p>
      </div>
    );
  }
  return null;
};

export function WeightLineChart({ data, targetWeight, startWeight }: Props) {
  const filtered = data.filter((d) => d.weightKg !== null) as { date: string; weightKg: number }[];

  const chartData = filtered.map((d) => ({
    date: format(new Date(d.date), 'MMM d'),
    weight: d.weightKg
  }));

  if (chartData.length === 0) {
    return (
      <div className='flex h-48 items-center justify-center rounded-xl bg-muted/40'>
        <p className='text-sm text-muted-foreground'>Log your weight to see the trend</p>
      </div>
    );
  }

  const minVal = Math.min(...chartData.map((d) => d.weight)) - 2;
  const maxVal = Math.max(...chartData.map((d) => d.weight)) + 2;

  return (
    <ResponsiveContainer width='100%' height={220}>
      <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id='weightGradient' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='5%' stopColor='#4F8EF7' stopOpacity={0.3} />
            <stop offset='95%' stopColor='#4F8EF7' stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' vertical={false} />
        <XAxis
          dataKey='date'
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          domain={[minVal, maxVal]}
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}kg`}
        />
        <Tooltip content={<CustomTooltip />} />
        {targetWeight && (
          <ReferenceLine
            y={targetWeight}
            stroke='#7B5EA7'
            strokeDasharray='6 3'
            label={{ value: 'Target', fontSize: 10, fill: '#7B5EA7', position: 'right' }}
          />
        )}
        {startWeight && chartData.length > 1 && (
          <ReferenceLine
            y={startWeight}
            stroke='hsl(var(--muted-foreground))'
            strokeDasharray='3 3'
          />
        )}
        <Area
          type='monotone'
          dataKey='weight'
          stroke='#4F8EF7'
          strokeWidth={2.5}
          fill='url(#weightGradient)'
          dot={{ fill: '#4F8EF7', r: 3, strokeWidth: 0 }}
          activeDot={{ r: 5, fill: '#4F8EF7', strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
