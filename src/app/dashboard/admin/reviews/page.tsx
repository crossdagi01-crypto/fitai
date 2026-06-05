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

  const mealPlans = await prisma.mealPlan.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { name: true, email: true, profile: { select: { goal: true } } } },
      review: true,
      meals: { take: 1, include: { foods: { take: 3 } } }
    }
  });

  const trainingPrograms = await prisma.trainingProgram.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      user: { select: { name: true, email: true, profile: { select: { goal: true } } } }
    }
  });

  const normalizedMealPlans = mealPlans.map((p) => ({
    id: p.id,
    type: 'meal' as const,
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
  }));

  const normalizedTrainingPrograms = trainingPrograms.map((p) => {
    let status = 'PENDING_REVIEW';
    if (p.status === 'active') status = 'APPROVED';
    if (p.status === 'flagged') status = 'FLAGGED';
    if (p.status === 'archived') status = 'ARCHIVED';
    if (p.status === 'pending_review') status = 'PENDING_REVIEW';
    if (p.status === 'under_review') status = 'UNDER_REVIEW';

    return {
      id: p.id,
      type: 'training' as const,
      userId: p.userId,
      userName: p.user.name ?? 'Unknown',
      userEmail: p.user.email,
      userGoal: p.user.profile?.goal ?? null,
      weekNumber: p.totalWeeks,
      totalKcal: null,
      proteinG: null,
      carbsG: null,
      fatG: null,
      status,
      safetyWarnings: [],
      safetyBlockers: [],
      hasReview: !!p.generalNotes,
      createdAt: p.createdAt.toISOString()
    };
  });

  const plans = [...normalizedMealPlans, ...normalizedTrainingPrograms].toSorted(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const stats = {
    pending: plans.filter((p) => p.status === 'PENDING_REVIEW').length,
    flagged: plans.filter((p) => p.status === 'FLAGGED').length,
    underReview: plans.filter((p) => p.status === 'UNDER_REVIEW').length,
    totalApproved: plans.filter((p) => p.status === 'APPROVED').length
  };

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Plan Reviews</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Review, approve, and flag AI-generated nutrition and training plans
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

        <AdminFullReviewQueue plans={plans} />
      </div>
    </PageContainer>
  );
}
