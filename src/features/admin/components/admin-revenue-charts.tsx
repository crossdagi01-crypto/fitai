'use client';

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CustomIcons } from '@/components/custom-icons';

interface Props {
  mrrSeries: { month: string; mrr: number; arr: number }[];
  planBreakdown: { plan: string; count: number; pricePerUser: number; color: string }[];
  freeCount: number;
}

export function AdminRevenueCharts({ mrrSeries, planBreakdown, freeCount }: Props) {
  const totalPaid = planBreakdown.reduce((s, p) => s + p.count, 0);

  const streams = planBreakdown.map((p) => ({
    name: p.plan,
    revenue: p.count * p.pricePerUser,
    users: p.count,
    color: p.color
  }));
  const totalRevenue = streams.reduce((s, t) => s + t.revenue, 0);

  return (
    <div className='grid gap-6 lg:grid-cols-2'>
      {/* MRR Line Chart */}
      <Card className='lg:col-span-2'>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm flex items-center gap-1.5'>
            <CustomIcons.Finance size={18} /> MRR Trend (6 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width='100%' height={220}>
            <LineChart data={mrrSeries} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' />
              <XAxis
                dataKey='month'
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12
                }}
                formatter={(v: number) => [`$${v.toLocaleString()}`, '']}
              />
              <Line
                type='monotone'
                dataKey='mrr'
                name='MRR'
                stroke='#4F8EF7'
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#4F8EF7' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Revenue Streams Breakdown */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm flex items-center gap-1.5'>
            <CustomIcons.Growth size={18} /> Revenue by Plan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width='100%' height={200}>
            <BarChart data={streams} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray='3 3' stroke='hsl(var(--border))' />
              <XAxis dataKey='name' tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12
                }}
                formatter={(v: number) => [`$${v.toLocaleString()}`, 'Revenue']}
              />
              <Bar dataKey='revenue' radius={[6, 6, 0, 0]}>
                {streams.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Subscription composition table */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm flex items-center gap-1.5'>
            <CustomIcons.Bank size={18} /> Subscription Composition
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className='space-y-3'>
            {[{ name: 'FREE', users: freeCount, revenue: 0, color: '#94a3b8' }, ...streams].map(
              (tier) => (
                <div key={tier.name} className='space-y-1'>
                  <div className='flex items-center justify-between text-sm'>
                    <div className='flex items-center gap-2'>
                      <div
                        className='h-2.5 w-2.5 rounded-full'
                        style={{ background: tier.color }}
                      />
                      <span className='font-medium'>{tier.name}</span>
                      <span className='text-xs text-muted-foreground'>{tier.users} users</span>
                    </div>
                    <span className='font-semibold text-sm'>
                      {tier.revenue > 0 ? `$${tier.revenue.toLocaleString()}/mo` : '—'}
                    </span>
                  </div>
                  <div className='h-2 rounded-full bg-muted overflow-hidden'>
                    <div
                      className='h-2 rounded-full transition-all duration-500'
                      style={{
                        width: `${totalPaid + freeCount > 0 ? (tier.users / (totalPaid + freeCount)) * 100 : 0}%`,
                        background: tier.color
                      }}
                    />
                  </div>
                </div>
              )
            )}

            <div className='pt-2 border-t flex justify-between text-sm font-bold'>
              <span>Total MRR</span>
              <span>${totalRevenue.toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
