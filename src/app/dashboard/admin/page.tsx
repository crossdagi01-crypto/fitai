import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Metadata } from 'next';
import { AdminReviewQueue } from '@/features/admin/components/admin-review-queue';
import { AdminClientTable } from '@/features/admin/components/admin-client-table';
import Link from 'next/link';
import { CustomIcons } from '@/components/custom-icons';
import { IconCreditCard, IconSettings } from '@tabler/icons-react';

export const metadata: Metadata = {
  title: 'Admin — FitLife AI',
  description: 'Admin dashboard for FitLife AI'
};

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  const [totalUsers, activeSubscriptions, pendingReviews, recentUsers, pendingPlans] =
    await Promise.all([
      prisma.user.count({ where: { role: 'CLIENT' } }),
      prisma.user.count({ where: { role: 'CLIENT', plan: { not: 'FREE' } } }),
      prisma.planReview.count({ where: { status: 'PENDING' } }),
      prisma.user.findMany({
        where: { role: 'CLIENT' },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { profile: { select: { goal: true, onboardingComplete: true } } }
      }),
      prisma.mealPlan.findMany({
        where: { status: { in: ['PENDING_REVIEW', 'FLAGGED'] } },
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          user: { select: { name: true, email: true } },
          review: true
        }
      })
    ]);

  // Monthly revenue (simplified)
  const proUsers = await prisma.user.count({ where: { role: 'CLIENT', plan: 'PRO' } });
  const eliteUsers = await prisma.user.count({ where: { role: 'CLIENT', plan: 'ELITE' } });
  const essentialUsers = await prisma.user.count({ where: { role: 'CLIENT', plan: 'ESSENTIAL' } });
  const monthlyRevenue = proUsers * 29 + eliteUsers * 59 + essentialUsers * 14;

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
      value: pendingReviews.toLocaleString(),
      icon: 'clipboard' as const,
      color: 'from-amber-500/10'
    },
    {
      label: 'MRR (est.)',
      value: `$${monthlyRevenue.toLocaleString()}`,
      icon: 'finance' as const,
      color: 'from-purple-500/10'
    }
  ];

  const statIconMap = {
    people: CustomIcons.People,
    billing: IconCreditCard,
    clipboard: CustomIcons.Clipboard,
    finance: CustomIcons.Finance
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
                href='/dashboard/admin/referral-manager'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <CustomIcons.Referral size={20} />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>Referral Program</div>
                    <div className='text-[10px] text-muted-foreground'>
                      Tiers, templates & quotas
                    </div>
                  </div>
                </div>
                <span className='text-xs text-muted-foreground'>→</span>
              </Link>
              <Link
                href='/dashboard/admin/settings'
                className='flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted border border-border/40 transition-colors'
              >
                <div className='flex items-center gap-2.5'>
                  <IconSettings size={20} />
                  <div className='text-left'>
                    <div className='text-xs font-bold'>AI Configuration</div>
                    <div className='text-[10px] text-muted-foreground'>Cost rates & providers</div>
                  </div>
                </div>
                <span className='text-xs text-muted-foreground'>→</span>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Review queue + client table */}
        <div className='grid gap-6 lg:grid-cols-2'>
          <AdminReviewQueue
            plans={pendingPlans.map((p) => ({
              id: p.id,
              userId: p.userId,
              userName: p.user.name ?? 'Unknown',
              userEmail: p.user.email,
              weekNumber: p.weekNumber,
              totalKcal: p.totalKcal,
              status: p.status,
              safetyWarnings: p.safetyWarnings,
              safetyBlockers: p.safetyBlockers,
              createdAt: p.createdAt.toISOString()
            }))}
          />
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
