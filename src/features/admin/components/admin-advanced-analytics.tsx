'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const COLORS = ['#4F8EF7', '#7B5EA7', '#10B981', '#F59E0B', '#EF4444'];

interface OverviewData {
  overview: {
    totalUsers: number;
    newUsers: number;
    activeUsers: number;
    totalRevenue: number;
    totalPartners: number;
    totalReferrals: number;
  };
  mrr: { month: string; revenue: number }[];
  planDistribution: { plan: string; count: number }[];
}

export function AdminAdvancedAnalytics() {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [retention, setRetention] = useState<
    { week: string; cohortSize: number; day7Retention: number }[]
  >([]);
  const [revenue, setRevenue] = useState<{ month: string; provider: string; revenue: number }[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/analytics?type=overview').then((r) => r.json()),
      fetch('/api/admin/analytics?type=retention').then((r) => r.json()),
      fetch('/api/admin/analytics?type=revenue').then((r) => r.json())
    ])
      .then(([ov, ret, rev]) => {
        setOverview(ov);
        setRetention(ret.cohorts ?? []);
        setRevenue(rev.revenueByMonth ?? []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className='grid grid-cols-2 lg:grid-cols-3 gap-4'>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className='h-32 animate-pulse bg-muted rounded-lg' />
        ))}
      </div>
    );
  }

  const stats = overview?.overview;

  return (
    <div className='space-y-6'>
      {/* KPI Cards */}
      <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3'>
        {[
          { label: 'Total Users', value: stats?.totalUsers ?? 0, color: 'text-blue-600' },
          { label: 'New (30d)', value: stats?.newUsers ?? 0, color: 'text-green-600' },
          { label: 'Active (30d)', value: stats?.activeUsers ?? 0, color: 'text-purple-600' },
          {
            label: 'Revenue (30d)',
            value: `${(stats?.totalRevenue ?? 0).toFixed(0)} ETB`,
            color: 'text-amber-600'
          },
          { label: 'Partners', value: stats?.totalPartners ?? 0, color: 'text-indigo-600' },
          { label: 'Referrals', value: stats?.totalReferrals ?? 0, color: 'text-pink-600' }
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardContent className='p-4 text-center'>
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className='text-xs text-muted-foreground mt-1'>{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        {/* MRR Chart */}
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-base'>Monthly Revenue (ETB)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width='100%' height={200}>
              <BarChart data={overview?.mrr ?? []}>
                <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
                <XAxis dataKey='month' tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => [`${v.toFixed(0)} ETB`, 'Revenue']} />
                <Bar dataKey='revenue' fill='#4F8EF7' radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Plan Distribution */}
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-base'>Plan Distribution</CardTitle>
          </CardHeader>
          <CardContent className='flex items-center gap-4'>
            <ResponsiveContainer width='60%' height={200}>
              <PieChart>
                <Pie
                  data={overview?.planDistribution ?? []}
                  dataKey='count'
                  nameKey='plan'
                  cx='50%'
                  cy='50%'
                  outerRadius={80}
                  label={({ plan, percent }) => `${plan} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {(overview?.planDistribution ?? []).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className='space-y-2'>
              {(overview?.planDistribution ?? []).map((p, i) => (
                <div key={p.plan} className='flex items-center gap-2 text-sm'>
                  <div
                    className='h-3 w-3 rounded-full'
                    style={{ backgroundColor: COLORS[i % COLORS.length] }}
                  />
                  <span className='font-medium'>{p.plan}</span>
                  <Badge variant='secondary' className='text-xs'>
                    {p.count}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Retention Cohorts */}
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-base'>Day-7 Retention by Cohort</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width='100%' height={200}>
              <LineChart data={[...retention].toReversed()}>
                <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
                <XAxis dataKey='week' tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit='%' />
                <Tooltip formatter={(v: number) => [`${v}%`, 'Day-7 Retention']} />
                <Line
                  type='monotone'
                  dataKey='day7Retention'
                  stroke='#7B5EA7'
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Revenue by Provider */}
        <Card>
          <CardHeader className='pb-2'>
            <CardTitle className='text-base'>Revenue by Provider</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width='100%' height={200}>
              <BarChart data={revenue.slice(0, 6)}>
                <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
                <XAxis dataKey='month' tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey='revenue' fill='#10B981' radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
