import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminFullReviewQueue } from '@/features/admin/components/admin-full-review-queue';
import { CustomIcons } from '@/components/custom-icons';

export const metadata: Metadata = {
  title: 'Plan Reviews — Admin | FitLife AI',
  description: 'Review and approve AI-generated meal and training plans'
};

export default async function AdminReviewsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  const plans = await prisma.mealPlan.findMany({
    where: { status: { in: ['PENDING_REVIEW', 'FLAGGED', 'UNDER_REVIEW'] } },
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { name: true, email: true, profile: { select: { goal: true } } } },
      review: true,
      meals: { take: 1, include: { foods: { take: 3 } } }
    }
  });

  const allPlans = await prisma.mealPlan.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
      review: true
    }
  });

  const stats = {
    pending: plans.filter((p) => p.status === 'PENDING_REVIEW').length,
    flagged: plans.filter((p) => p.status === 'FLAGGED').length,
    underReview: plans.filter((p) => p.status === 'UNDER_REVIEW').length,
    totalApproved: allPlans.filter((p) => p.status === 'APPROVED').length
  };

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Plan Reviews</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Review, approve, and flag AI-generated nutrition plans
          </p>
        </div>

        {/* Stats row */}
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {[
            {
              label: 'Pending Review',
              value: stats.pending,
              iconKey: 'Pending' as const,
              bg: 'from-amber-500/10'
            },
            {
              label: 'Flagged',
              value: stats.flagged,
              iconKey: 'Error' as const,
              bg: 'from-red-500/10'
            },
            {
              label: 'Under Review',
              value: stats.underReview,
              iconKey: 'Info' as const,
              bg: 'from-blue-500/10'
            },
            {
              label: 'Approved (All Time)',
              value: stats.totalApproved,
              iconKey: 'Active' as const,
              bg: 'from-green-500/10'
            }
          ].map((s) => {
            const StatusDot = CustomIcons.Status[s.iconKey];
            return (
              <div
                key={s.label}
                className={`rounded-xl border bg-gradient-to-br ${s.bg} to-transparent p-4`}
              >
                <div className='mb-2 flex items-center h-6'>
                  <StatusDot size={12} animated={s.iconKey === 'Active'} />
                </div>
                <div className='text-2xl font-bold'>{s.value}</div>
                <div className='text-xs text-muted-foreground mt-0.5'>{s.label}</div>
              </div>
            );
          })}
        </div>

        <AdminFullReviewQueue
          plans={plans.map((p) => ({
            id: p.id,
            userId: p.userId,
            userName: p.user.name ?? 'Unknown',
            userEmail: p.user.email,
            userGoal: p.user.profile?.goal ?? null,
            weekNumber: p.weekNumber,
            totalKcal: p.totalKcal,
            proteinG: p.proteinG,
            carbsG: p.carbsG,
            fatG: p.fatG,
            status: p.status,
            safetyWarnings: p.safetyWarnings,
            safetyBlockers: p.safetyBlockers,
            hasReview: !!p.review,
            createdAt: p.createdAt.toISOString()
          }))}
        />
      </div>
    </PageContainer>
  );
}
