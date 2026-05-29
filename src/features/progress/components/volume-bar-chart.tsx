'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

interface DataPoint {
  day: string; // "Mon"
  volume: number; // total sets × reps (or minutes for cardio)
  sessions: number;
}

interface Props {
  data: DataPoint[];
}

const CustomTooltip = ({
  active,
  payload,
  label
}: {
  active?: boolean;
  payload?: { value: number; payload: DataPoint }[];
  label?: string;
}) => {
  if (active && payload?.length) {
    return (
      <div className='rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-sm'>
        <p className='text-xs text-muted-foreground mb-1'>{label}</p>
        <p className='text-base font-bold'>{payload[0].value} sets</p>
        <p className='text-xs text-muted-foreground'>
          {payload[0].payload.sessions} session{payload[0].payload.sessions !== 1 ? 's' : ''}
        </p>
      </div>
    );
  }
  return null;
};

export function VolumeBarChart({ data }: Props) {
  if (data.every((d) => d.volume === 0)) {
    return (
      <div className='flex h-40 items-center justify-center rounded-xl bg-muted/40'>
        <p className='text-sm text-muted-foreground'>Complete workouts to see volume</p>
      </div>
    );
  }

  const maxVol = Math.max(...data.map((d) => d.volume));

  return (
    <ResponsiveContainer width='100%' height={180}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' vertical={false} />
        <XAxis
          dataKey='day'
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--muted))', radius: 6 }} />
        <Bar dataKey='volume' radius={[6, 6, 0, 0]} maxBarSize={40}>
          {data.map((entry, idx) => (
            <Cell
              key={idx}
              fill={
                entry.volume === maxVol
                  ? '#4F8EF7'
                  : entry.volume > 0
                    ? '#7B5EA7'
                    : 'hsl(var(--muted))'
              }
              opacity={entry.volume === 0 ? 0.3 : 1}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
