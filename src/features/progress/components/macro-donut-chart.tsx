'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface Props {
  protein: number; // grams
  carbs: number;
  fat: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
}

const COLORS = {
  protein: '#4F8EF7',
  carbs: '#7B5EA7',
  fat: '#F7A24F'
};

const CustomTooltip = ({
  active,
  payload
}: {
  active?: boolean;
  payload?: { name: string; value: number; payload: { unit: string } }[];
}) => {
  if (active && payload?.length) {
    return (
      <div className='rounded-xl border bg-background/95 p-3 shadow-lg backdrop-blur-sm text-sm'>
        <p className='font-semibold'>{payload[0].name}</p>
        <p>{payload[0].value}g</p>
      </div>
    );
  }
  return null;
};

export function MacroDonutChart({
  protein,
  carbs,
  fat,
  targetProtein,
  targetCarbs,
  targetFat
}: Props) {
  const data = [
    { name: 'Protein', value: protein, target: targetProtein, color: COLORS.protein },
    { name: 'Carbs', value: carbs, target: targetCarbs, color: COLORS.carbs },
    { name: 'Fat', value: fat, target: targetFat, color: COLORS.fat }
  ];

  const totalKcal = protein * 4 + carbs * 4 + fat * 9;
  const totalTarget = targetProtein * 4 + targetCarbs * 4 + targetFat * 9;
  const pct = totalTarget > 0 ? Math.round((totalKcal / totalTarget) * 100) : 0;

  return (
    <div className='flex flex-col items-center gap-4'>
      <div className='relative'>
        <ResponsiveContainer width={180} height={180}>
          <PieChart>
            <Pie
              data={data}
              cx='50%'
              cy='50%'
              innerRadius={55}
              outerRadius={80}
              dataKey='value'
              strokeWidth={0}
              paddingAngle={3}
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none'>
          <span className='text-2xl font-bold'>{pct}%</span>
          <span className='text-xs text-muted-foreground'>{totalKcal} kcal</span>
        </div>
      </div>

      {/* Macro breakdown */}
      <div className='w-full space-y-2'>
        {data.map((macro) => (
          <div key={macro.name} className='space-y-1'>
            <div className='flex items-center justify-between text-xs'>
              <div className='flex items-center gap-1.5'>
                <div className='h-2 w-2 rounded-full' style={{ background: macro.color }} />
                <span className='font-medium'>{macro.name}</span>
              </div>
              <span className='text-muted-foreground'>
                {macro.value}g / {macro.target}g
              </span>
            </div>
            <div className='h-1.5 w-full rounded-full bg-muted'>
              <div
                className='h-1.5 rounded-full transition-all duration-700'
                style={{
                  width: `${Math.min(100, macro.target > 0 ? (macro.value / macro.target) * 100 : 0)}%`,
                  background: macro.color
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
