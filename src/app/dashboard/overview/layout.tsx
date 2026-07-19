import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import React from 'react';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  DollarSign,
  UserPlus,
  Users,
  Activity,
  ArrowUpRight,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  Handshake,
  Dumbbell,
  Crown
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

  // ─── Aggregate REAL metrics from ALL users ───────────────────────────
  const allUsers = await dbSafe(
    () =>
      prisma.user.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          plan: true,
          createdAt: true,
          image: true
        }
      }),
    [],
    'layout/allUsers'
  );

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Role breakdown
  const totalUsers = allUsers.length;
  const clientCount = allUsers.filter((u) => u.role === 'CLIENT').length;
  const adminCount = allUsers.filter((u) => u.role === 'ADMIN').length;
  const partnerCount = allUsers.filter((u) => u.role === 'PARTNER').length;
  const coachCount = allUsers.filter((u) => u.role === 'COACH').length;

  // Plan breakdown
  const proUsers = allUsers.filter((u) => u.plan === 'PRO').length;
  const eliteUsers = allUsers.filter((u) => u.plan === 'ELITE').length;
  const essentialUsers = allUsers.filter((u) => u.plan === 'ESSENTIAL').length;
  const freeUsers = allUsers.filter((u) => u.plan === 'FREE').length;

  // New signups (ALL roles, not just CLIENT)
  const newSignups30d = allUsers.filter((u) => u.createdAt >= thirtyDaysAgo).length;
  const prevSignups30d = allUsers.filter(
    (u) => u.createdAt >= sixtyDaysAgo && u.createdAt < thirtyDaysAgo
  ).length;
  const newSignups7d = allUsers.filter((u) => u.createdAt >= sevenDaysAgo).length;

  // Revenue from subscription events
  const totalRevenueSum = await dbSafe(
    () =>
      prisma.subscriptionEvent.aggregate({
        where: { eventType: { in: ['invoice_paid', 'subscription_created'] } },
        _sum: { amount: true }
      }),
    { _sum: { amount: 0 } },
    'layout/totalRevenue'
  );
  const totalRevenue = totalRevenueSum._sum.amount ?? 0;

  // Revenue last 30d vs previous 30d
  const revenue30d = await dbSafe(
    () =>
      prisma.subscriptionEvent.aggregate({
        where: {
          eventType: { in: ['invoice_paid', 'subscription_created'] },
          createdAt: { gte: thirtyDaysAgo }
        },
        _sum: { amount: true }
      }),
    { _sum: { amount: 0 } },
    'layout/revenue30d'
  );
  const revenuePrev30d = await dbSafe(
    () =>
      prisma.subscriptionEvent.aggregate({
        where: {
          eventType: { in: ['invoice_paid', 'subscription_created'] },
          createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo }
        },
        _sum: { amount: true }
      }),
    { _sum: { amount: 0 } },
    'layout/revenuePrev30d'
  );
  const revCurrent = revenue30d._sum.amount ?? 0;
  const revPrevious = revenuePrev30d._sum.amount ?? 0;
  const revenueGrowth =
    revPrevious > 0 ? ((revCurrent - revPrevious) / revPrevious) * 100 : revCurrent > 0 ? 100 : 0;

  const growthRate =
    prevSignups30d > 0
      ? ((newSignups30d - prevSignups30d) / prevSignups30d) * 100
      : newSignups30d > 0
        ? 100
        : 0;

  // Additional stats
  const totalProfiles = await dbSafe(
    () => prisma.userProfile.count({ where: { onboardingComplete: true } }),
    0,
    'layout/totalProfiles'
  );
  const totalMealPlans = await dbSafe(() => prisma.mealPlan.count(), 0, 'layout/totalMealPlans');
  const totalTrainingPrograms = await dbSafe(
    () => prisma.trainingProgram.count(),
    0,
    'layout/totalTrainingPrograms'
  );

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

      {/* ─── Primary metrics (4 cards) ──────────────────────────────── */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
        {/* Metric 1 — Total Revenue */}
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
              {totalRevenue.toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0
              })}
            </h4>
            <p className='text-[10px] text-muted-foreground/80 mt-1 flex items-center gap-1 font-medium'>
              <span
                className={`font-semibold flex items-center gap-0.5 ${revenueGrowth >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
              >
                {revenueGrowth >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                {revenueGrowth >= 0 ? '+' : ''}
                {revenueGrowth.toFixed(0)}%
              </span>
              <span>MRR</span>
            </p>
          </div>
        </div>

        {/* Metric 2 — New Signups (all roles) */}
        <div className='relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[120px] transition-all hover:border-border/80'>
          <div className='flex items-center justify-between text-muted-foreground'>
            <span className='text-[11px] font-semibold uppercase tracking-wider'>New Signups</span>
            <div className='p-2 rounded-xl bg-primary/5 text-primary border border-primary/10'>
              <UserPlus size={14} />
            </div>
          </div>
          <div>
            <h4 className='text-2xl font-black text-foreground tracking-tight tabular-nums'>
              +{newSignups30d}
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

        {/* Metric 3 — Total Users (all roles) */}
        <div className='relative overflow-hidden rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-5 flex flex-col justify-between min-h-[120px] transition-all hover:border-border/80'>
          <div className='flex items-center justify-between text-muted-foreground'>
            <span className='text-[11px] font-semibold uppercase tracking-wider'>Total Users</span>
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
                <TrendingUp size={10} /> +{newSignups7d} this week
              </span>
            </p>
          </div>
        </div>

        {/* Metric 4 — Growth Velocity */}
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

      {/* ─── Role & Plan Breakdown Cards ───────────────────────────── */}
      <div className='grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3'>
        {/* Role cards */}
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <Users size={12} className='text-blue-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Clients
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{clientCount}</p>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <ShieldCheck size={12} className='text-amber-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Admins
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{adminCount}</p>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <Handshake size={12} className='text-purple-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Partners
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{partnerCount}</p>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <Dumbbell size={12} className='text-teal-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Coaches
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{coachCount}</p>
        </div>
        {/* Plan cards */}
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <span className='w-2 h-2 rounded-full bg-zinc-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Free
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{freeUsers}</p>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <span className='w-2 h-2 rounded-full bg-sky-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Essential
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{essentialUsers}</p>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <Crown size={12} className='text-amber-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Pro
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{proUsers}</p>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-3 text-center'>
          <div className='flex items-center justify-center gap-1.5 mb-1.5'>
            <Crown size={12} className='text-rose-400' />
            <span className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground'>
              Elite
            </span>
          </div>
          <p className='text-lg font-black text-foreground tabular-nums'>{eliteUsers}</p>
        </div>
      </div>

      {/* ─── Platform Activity Row ─────────────────────────────────── */}
      <div className='grid grid-cols-3 gap-4'>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-4 flex items-center justify-between'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 mb-1'>
              Onboarded Profiles
            </p>
            <p className='text-xl font-black text-foreground tabular-nums'>{totalProfiles}</p>
          </div>
          <div className='text-xs font-semibold text-muted-foreground/50'>/ {totalUsers} users</div>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-4 flex items-center justify-between'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 mb-1'>
              Meal Plans Created
            </p>
            <p className='text-xl font-black text-foreground tabular-nums'>{totalMealPlans}</p>
          </div>
          <div className='text-xs font-semibold text-emerald-400/60'>Active</div>
        </div>
        <div className='rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-4 flex items-center justify-between'>
          <div>
            <p className='text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 mb-1'>
              Training Programs
            </p>
            <p className='text-xl font-black text-foreground tabular-nums'>
              {totalTrainingPrograms}
            </p>
          </div>
          <div className='text-xs font-semibold text-emerald-400/60'>Active</div>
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
