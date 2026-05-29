'use client';

import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  signupSeries: { date: string; count: number }[];
  goalDistribution: { name: string; value: number }[];
  planDistribution: { name: string; value: number }[];
}

const GOAL_COLORS: Record<string, string> = {
  HEALTHY: '#22c55e',
  MUSCLE_GAIN: '#3b82f6',
  WEIGHT_LOSS: '#f97316',
  WEIGHT_GAIN: '#a855f7',
  NO_GOAL: '#94a3b8'
};

const PLAN_COLORS: Record<string, string> = {
  FREE: '#94a3b8',
  ESSENTIAL: '#4F8EF7',
  PRO: '#7B5EA7',
  ELITE: '#F7A24F'
};

export function AdminAnalyticsCharts({ signupSeries, goalDistribution, planDistribution }: Props) {
  return (
    <div className='grid gap-6 lg:grid-cols-2'>
      {/* Daily Signups Area Chart */}
      <Card className='lg:col-span-2'>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm'>📈 Daily New Signups (Last 30 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width='100%' height={220}>
            <AreaChart data={signupSeries} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id='signupGrad' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='5%' stopColor='#4F8EF7' stopOpacity={0.3} />
                  <stop offset='95%' stopColor='#4F8EF7' stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' />
              <XAxis
                dataKey='date'
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(v) => v.slice(5)}
              />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12
                }}
              />
              <Area
                type='monotone'
                dataKey='count'
                name='New Users'
                stroke='#4F8EF7'
                strokeWidth={2}
                fill='url(#signupGrad)'
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Goal Distribution Pie */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm'>🎯 Goal Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width='100%' height={220}>
            <PieChart>
              <Pie
                data={goalDistribution}
                dataKey='value'
                nameKey='name'
                cx='50%'
                cy='50%'
                outerRadius={80}
                label={({ name, percent }) =>
                  `${name.replace('_', ' ')} (${(percent * 100).toFixed(0)}%)`
                }
                labelLine={false}
              >
                {goalDistribution.map((entry) => (
                  <Cell key={entry.name} fill={GOAL_COLORS[entry.name] ?? '#94a3b8'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Plan Distribution Bar */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm'>💳 Subscription Plan Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width='100%' height={220}>
            <BarChart data={planDistribution} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' />
              <XAxis dataKey='name' tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12
                }}
              />
              <Bar dataKey='value' name='Users' radius={[6, 6, 0, 0]}>
                {planDistribution.map((entry) => (
                  <Cell key={entry.name} fill={PLAN_COLORS[entry.name] ?? '#94a3b8'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
