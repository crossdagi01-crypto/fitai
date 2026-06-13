import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Metadata } from 'next';
import { AdminReviewQueue } from '@/features/admin/components/admin-review-queue';
import { AdminClientTable } from '@/features/admin/components/admin-client-table';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';

export const metadata: Metadata = {
  title: 'Admin — FitLife AI',
  description: 'Admin dashboard for FitLife AI'
};

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  const [
    totalUsers,
    activeSubscriptions,
    recentUsers,
    pendingMealPlans,
    pendingTrainingPrograms,
    proUsers,
    eliteUsers,
    essentialUsers
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'CLIENT' } }),
    prisma.user.count({ where: { role: 'CLIENT', plan: { not: 'FREE' } } }),
    prisma.user.findMany({
      where: { role: 'CLIENT' },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { profile: { select: { goal: true, onboardingComplete: true } } }
    }),
    // Meal plans needing review
    prisma.mealPlan.findMany({
      where: { status: { in: ['PENDING_REVIEW', 'FLAGGED', 'UNDER_REVIEW'] } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        user: { select: { name: true, email: true } },
        review: true
      }
    }),
    // Training programs needing review
    prisma.trainingProgram.findMany({
      where: { status: { in: ['pending_review', 'flagged', 'under_review'] } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        user: { select: { name: true, email: true } }
      }
    }),
    prisma.user.count({ where: { role: 'CLIENT', plan: 'PRO' } }),
    prisma.user.count({ where: { role: 'CLIENT', plan: 'ELITE' } }),
    prisma.user.count({ where: { role: 'CLIENT', plan: 'ESSENTIAL' } })
  ]);

  const monthlyRevenue = proUsers * 29 + eliteUsers * 59 + essentialUsers * 14;

  // Combine meal + training pending items for the review queue widget
  const combinedPendingPlans = [
    ...pendingMealPlans.map((p) => ({
      id: p.id,
      type: 'meal' as const,
      userId: p.userId,
      userName: p.user.name ?? 'Unknown',
      userEmail: p.user.email,
      weekNumber: p.weekNumber,
      totalKcal: p.totalKcal,
      status: p.status,
      safetyWarnings: p.safetyWarnings,
      safetyBlockers: p.safetyBlockers,
      createdAt: p.createdAt.toISOString()
    })),
    ...pendingTrainingPrograms.map((p) => ({
      id: p.id,
      type: 'training' as const,
      userId: p.userId,
      userName: p.user.name ?? 'Unknown',
      userEmail: p.user.email,
      weekNumber: p.totalWeeks,
      totalKcal: null,
      status:
        p.status === 'pending_review'
          ? 'PENDING_REVIEW'
          : p.status === 'flagged'
            ? 'FLAGGED'
            : p.status === 'under_review'
              ? 'UNDER_REVIEW'
              : p.status.toUpperCase(),
      safetyWarnings: [],
      safetyBlockers: [],
      createdAt: p.createdAt.toISOString()
    }))
  ].toSorted((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const totalPendingReviews = combinedPendingPlans.length;

  const stats = [
    {
      label: 'Total Clients',
      value: totalUsers.toLocaleString(),
      icon: 'people' as const,
      color: 'from-blue-500/10'
    },
    {
      label: 'Active Subs',
      value: activeSubscriptions.toLocaleString(),
      icon: 'billing' as const,
      color: 'from-green-500/10'
    },
    {
      label: 'Pending Reviews',
      value: totalPendingReviews.toLocaleString(),
      icon: 'clipboard' as const,
      color: totalPendingReviews > 0 ? 'from-amber-500/10' : 'from-green-500/10'
    },
    {
      label: 'MRR (est.)',
      value: `$${monthlyRevenue.toLocaleString()}`,
      icon: 'finance' as const,
      color: 'from-purple-500/10'
    }
  ];

  const statIconMap = {
    people: Icons.user,
    billing: Icons.creditCard,
    clipboard: Icons.post,
    finance: Icons.billing
  };

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Admin Panel</h1>
          <p className='text-sm text-muted-foreground mt-1'>Platform overview and management</p>
        </div>

        {/* Stats */}
        <div className='grid grid-cols-2 gap-4 sm:grid-cols-4'>
          {stats.map((stat) => (
            <Card
              key={stat.label}
              className={`bg-gradient-to-br ${stat.color} to-transparent border-0`}
            >
              <CardContent className='p-4'>
                <div className='mb-2'>
                  {(() => {
                    const IC = statIconMap[stat.icon];
                    return <IC size={24} />;
                  })()}
                </div>
                <div className='text-2xl font-bold'>{stat.value}</div>
                <div className='text-xs text-muted-foreground mt-0.5'>{stat.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Middle grid for distribution and actions */}
        <div className='grid gap-6 md:grid-cols-3'>
          <Card className='md:col-span-2'>
            <CardHeader className='pb-3'>
              <CardTitle className='text-sm flex items-center gap-1.5'>
                <CustomIcons.Growth size={14} /> Subscription Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className='space-y-3'>
                {[
                  { plan: 'FREE', count: totalUsers - activeSubscriptions, color: '#94a3b8' },
                  { plan: 'ESSENTIAL', count: essentialUsers, color: '#4F8EF7', price: '$14' },
                  { plan: 'PRO', count: proUsers, color: '#7B5EA7', price: '$29' },
                  { plan: 'ELITE', count: eliteUsers, color: '#F7A24F', price: '$59' }
                ].map((tier) => (
                  <div key={tier.plan} className='space-y-1'>
                    <div className='flex items-center justify-between text-sm'>
                      <div className='flex items-center gap-2'>
                        <div
                          className='h-2.5 w-2.5 rounded-full'
                          style={{ background: tier.color }}
                        />
                        <span className='font-medium'>{tier.plan}</span>
                        {tier.price && (
                          <span className='text-xs text-muted-foreground'>{tier.price}/mo</span>
                        )}
                      </div>
                      <span className='font-semibold'>{tier.count} users</span>
                    </div>
                    <div className='h-2 rounded-full bg-muted'>
                      <div
                        className='h-2 rounded-full transition-all'
                        style={{
                          width: `${totalUsers > 0 ? (tier.count / totalUsers) * 100 : 0}%`,
                          background: tier.color
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='pb-3'>
              <CardTitle className='text-sm flex items-center gap-1.5'>
                <CustomIcons.Shield size={14} /> Admin Modules
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-2'>
              <Link
                href='/dashboard/admin/reviews'
                className='flex items-center justify-between p-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <CustomIcons.Clipboard size={20} className='text-amber-500' />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>Plan Reviews</div>
                    <div className='text-[10px] text-muted-foreground'>
                      {totalPendingReviews} pending · Meal &amp; Training
                    </div>
                  </div>
                </div>
                <Icons.chevronRight size={14} className='text-muted-foreground' />
              </Link>
              <Link
                href='/dashboard/admin/clients'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <Icons.user size={20} />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>Clients</div>
                    <div className='text-[10px] text-muted-foreground'>
                      Manage all platform users
                    </div>
                  </div>
                </div>
                <Icons.chevronRight size={14} className='text-muted-foreground' />
              </Link>
              <Link
                href='/dashboard/admin/locations'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <Icons.mapPin size={20} className='text-foreground' />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>Locations Directory</div>
                    <div className='text-[10px] text-muted-foreground'>
                      Manage gyms &amp; clean-eating cafes
                    </div>
                  </div>
                </div>
                <Icons.chevronRight size={14} className='text-muted-foreground' />
              </Link>
              <Link
                href='/dashboard/admin/trainers'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <Icons.user size={20} className='text-foreground' />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>Trainer Management</div>
                    <div className='text-[10px] text-muted-foreground'>
                      Commission splits &amp; trainer credentials
                    </div>
                  </div>
                </div>
                <Icons.chevronRight size={14} className='text-muted-foreground' />
              </Link>
              <Link
                href='/dashboard/admin/referral-manager'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <Icons.workspace size={20} />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>Referral Program</div>
                    <div className='text-[10px] text-muted-foreground'>
                      Tiers, templates &amp; quotas
                    </div>
                  </div>
                </div>
                <Icons.chevronRight size={14} className='text-muted-foreground' />
              </Link>
              <Link
                href='/dashboard/admin/settings'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <Icons.settings size={20} />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>AI Configuration</div>
                    <div className='text-[10px] text-muted-foreground'>
                      Cost rates &amp; providers
                    </div>
                  </div>
                </div>
                <Icons.chevronRight size={14} className='text-muted-foreground' />
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Review queue + client table */}
        <div className='grid gap-6 lg:grid-cols-2'>
          <AdminReviewQueue plans={combinedPendingPlans} />
          <AdminClientTable
            clients={recentUsers.map((u) => ({
              id: u.id,
              name: u.name ?? 'Unknown',
              email: u.email,
              plan: u.plan,
              role: u.role,
              goal: u.profile?.goal ?? null,
              onboardingComplete: u.profile?.onboardingComplete ?? false,
              createdAt: u.createdAt.toISOString()
            }))}
          />
        </div>
      </div>
    </PageContainer>
  );
}
