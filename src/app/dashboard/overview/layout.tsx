import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import React from 'react';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  DollarSign,
  UserPlus,
  Users,
  Activity,
  ArrowUpRight,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { DashboardTimeframeSelector } from '@/features/overview/components/timeframe-selector';

export default async function OverViewLayout({
  sales,
  pie_stats,
  bar_stats,
  area_stats,
  children
}: {
  sales: React.ReactNode;
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
  area_stats: React.ReactNode;
  children: React.ReactNode;
}) {
  const session = await auth();
  const role = session?.user?.role;
  const isImpersonating = (session as any)?.isImpersonating;
  const showAdminDashboard = role === 'ADMIN' || isImpersonating;

  // For clients (who are not being impersonated), render only the client dashboard (children)
  if (!showAdminDashboard) {
    return <>{children}</>;
  }

  // Calculate real metrics for admin overview using a single database query to avoid connection pool exhaustion
  const clients = await prisma.user.findMany({
    where: { role: 'CLIENT' },
    select: { plan: true, createdAt: true }
  });

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);

  const totalUsers = clients.length;
  const proUsers = clients.filter((c) => c.plan === 'PRO').length;
  const eliteUsers = clients.filter((c) => c.plan === 'ELITE').length;
  const essentialUsers = clients.filter((c) => c.plan === 'ESSENTIAL').length;
  const newCustomers = clients.filter((c) => c.createdAt >= thirtyDaysAgo).length;
  const prevNewCustomers = clients.filter(
    (c) => c.createdAt >= sixtyDaysAgo && c.createdAt < thirtyDaysAgo
  ).length;

  const monthlyRevenue = proUsers * 29 + eliteUsers * 59 + essentialUsers * 14;
  const growthRate =
    prevNewCustomers > 0
      ? ((newCustomers - prevNewCustomers) / prevNewCustomers) * 100
      : newCustomers > 0
        ? 100
        : 0;

  const adminContent = (
    <div className='space-y-6'>
      {/* Timeframe Controller Bar */}
      <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card/30 backdrop-blur-md p-4 border border-border/30 rounded-2xl'>
        <div>
          <h2 className='text-sm font-bold text-foreground'>Global Control Panel</h2>
          <p className='text-[10px] text-muted-foreground/80 mt-0.5'>
            Toggle timeframe queries instantly across all SaaS widgets
          </p>
        </div>
        <DashboardTimeframeSelector />
      </div>

      {/* Sleek metrics bar */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
        {/* Metric 1 */}
        <div className='relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[120px] transition-all hover:border-border/80'>
          <div className='flex items-center justify-between text-muted-foreground'>
            <span className='text-[11px] font-semibold uppercase tracking-wider'>
              Total Revenue
            </span>
            <div className='p-2 rounded-xl bg-primary/5 text-primary border border-primary/10'>
              <DollarSign size={14} />
            </div>
          </div>
          <div>
            <h4 className='text-2xl font-black text-foreground tracking-tight tabular-nums'>
              $
              {monthlyRevenue.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              })}
            </h4>
            <p className='text-[10px] text-muted-foreground/80 mt-1 flex items-center gap-1 font-medium'>
              <span className='text-emerald-400 font-semibold flex items-center gap-0.5'>
                <TrendingUp size={10} /> +12.5%
              </span>
              <span>MRR</span>
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className='relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[120px] transition-all hover:border-border/80'>
          <div className='flex items-center justify-between text-muted-foreground'>
            <span className='text-[11px] font-semibold uppercase tracking-wider'>New Clients</span>
            <div className='p-2 rounded-xl bg-primary/5 text-primary border border-primary/10'>
              <UserPlus size={14} />
            </div>
          </div>
          <div>
            <h4 className='text-2xl font-black text-foreground tracking-tight tabular-nums'>
              +{newCustomers}
            </h4>
            <p className='text-[10px] text-muted-foreground/80 mt-1 flex items-center gap-1 font-medium'>
              <span
                className={`font-semibold flex items-center gap-0.5 ${growthRate >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
              >
                {growthRate >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {growthRate >= 0 ? '+' : ''}
                {growthRate.toFixed(0)}%
              </span>
              <span>last 30d</span>
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className='relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[120px] transition-all hover:border-border/80'>
          <div className='flex items-center justify-between text-muted-foreground'>
            <span className='text-[11px] font-semibold uppercase tracking-wider'>Active Users</span>
            <div className='p-2 rounded-xl bg-primary/5 text-primary border border-primary/10'>
              <Users size={14} />
            </div>
          </div>
          <div>
            <h4 className='text-2xl font-black text-foreground tracking-tight tabular-nums'>
              {totalUsers.toLocaleString()}
            </h4>
            <p className='text-[10px] text-muted-foreground/80 mt-1 flex items-center gap-1 font-medium'>
              <span className='text-emerald-400 font-semibold flex items-center gap-0.5'>
                <TrendingUp size={10} /> Stable
              </span>
              <span>accounts</span>
            </p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className='relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[120px] transition-all hover:border-border/80'>
          <div className='flex items-center justify-between text-muted-foreground'>
            <span className='text-[11px] font-semibold uppercase tracking-wider'>
              Growth velocity
            </span>
            <div className='p-2 rounded-xl bg-primary/5 text-primary border border-primary/10'>
              <Activity size={14} />
            </div>
          </div>
          <div>
            <h4 className='text-2xl font-black text-foreground tracking-tight tabular-nums'>
              {growthRate >= 0 ? '+' : ''}
              {growthRate.toFixed(1)}%
            </h4>
            <p className='text-[10px] text-muted-foreground/80 mt-1 flex items-center gap-1 font-medium'>
              <span className='text-emerald-400 font-semibold flex items-center gap-0.5'>
                <ArrowUpRight size={10} /> Active
              </span>
              <span>velocity</span>
            </p>
          </div>
        </div>
      </div>

      {/* Main visual charts layout */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-6'>
        <div className='lg:col-span-4 h-full'>{bar_stats}</div>
        <div className='lg:col-span-3 h-full'>{sales}</div>
        <div className='lg:col-span-4 h-full'>{area_stats}</div>
        <div className='lg:col-span-3 h-full'>{pie_stats}</div>
      </div>
    </div>
  );

  return (
    <PageContainer>
      <Tabs defaultValue='admin' className='w-full space-y-6'>
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/40 pb-4'>
          <div>
            <h1 className='text-2xl font-black tracking-tight text-foreground'>Management</h1>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Switch between administrative control and personal workout program overview.
            </p>
          </div>
          <TabsList className='grid grid-cols-2 w-full sm:w-[320px] bg-muted/40 p-1 rounded-xl'>
            <TabsTrigger
              value='admin'
              className='gap-2 rounded-lg font-semibold text-xs transition-all'
            >
              <Icons.dashboard className='h-3.5 w-3.5' />
              SaaS Overview
            </TabsTrigger>
            <TabsTrigger
              value='client'
              className='gap-2 rounded-lg font-semibold text-xs transition-all'
            >
              <Icons.user className='h-3.5 w-3.5' />
              Fitness Profile
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value='admin' className='space-y-4 outline-none focus:outline-none'>
          {adminContent}
        </TabsContent>
        <TabsContent value='client' className='outline-none focus:outline-none'>
          {children}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
