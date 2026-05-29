/* eslint-disable no-underscore-dangle */
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminAnalyticsCharts } from '@/features/admin/components/admin-analytics-charts';
import { CustomIcons } from '@/components/custom-icons';
import { Icons } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Analytics — Admin | FitLife AI',
  description: 'Platform engagement and growth analytics'
};

export default async function AdminAnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(now.getDate() - 30);

  // Aggregate signup counts for last 30 days (group by date)
  const recentUsers = await prisma.user.findMany({
    where: { role: 'CLIENT', createdAt: { gte: thirtyDaysAgo } },
    select: { createdAt: true, plan: true, profile: { select: { goal: true } } },
    orderBy: { createdAt: 'asc' }
  });

  // Goal distribution
  const goalCounts: Record<string, number> = {};
  for (const u of recentUsers) {
    const goal = u.profile?.goal ?? 'NO_GOAL';
    goalCounts[goal] = (goalCounts[goal] ?? 0) + 1;
  }

  // Plan distribution
  const planCounts = await prisma.user.groupBy({
    where: { role: 'CLIENT' },
    by: ['plan'],
    _count: { plan: true }
  });

  // Sessions completed in last 30 days (engagement)
  const completedSessions = await prisma.trainingSession.count({
    where: { status: 'COMPLETED', completedAt: { gte: thirtyDaysAgo } }
  });

  // Meals plans approved in last 30 days
  const approvedPlans = await prisma.mealPlan.count({
    where: { status: 'APPROVED', createdAt: { gte: thirtyDaysAgo } }
  });

  // Daily signup series
  const signupByDay: Record<string, number> = {};
  for (const u of recentUsers) {
    const day = u.createdAt.toISOString().split('T')[0];
    signupByDay[day] = (signupByDay[day] ?? 0) + 1;
  }

  const signupSeries = Object.entries(signupByDay).map(([date, count]) => ({
    date,
    count
  }));

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Analytics</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Platform engagement metrics (last 30 days)
          </p>
        </div>

        {/* Summary */}
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {[
            { label: 'New Signups (30d)', value: recentUsers.length, Icon: CustomIcons.Person },
            { label: 'Workouts Completed', value: completedSessions, Icon: CustomIcons.Strength },
            { label: 'Plans Approved', value: approvedPlans, Icon: CustomIcons.Clipboard },
            {
              label: 'Active Plans',
              value: recentUsers.filter((u) => u.plan !== 'FREE').length,
              Icon: Icons.billing
            }
          ].map((s) => (
            <div key={s.label} className='rounded-xl border bg-card p-4'>
              <div className='mb-2'>
                <s.Icon size={22} />
              </div>
              <div className='text-2xl font-bold'>{s.value.toLocaleString()}</div>
              <div className='text-xs text-muted-foreground mt-0.5'>{s.label}</div>
            </div>
          ))}
        </div>

        <AdminAnalyticsCharts
          signupSeries={signupSeries}
          goalDistribution={Object.entries(goalCounts).map(([name, value]) => ({ name, value }))}
          planDistribution={planCounts.map((p) => ({ name: p.plan, value: p._count.plan }))}
        />
      </div>
    </PageContainer>
  );
}
