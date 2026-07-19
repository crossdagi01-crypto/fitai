import { Metadata } from 'next';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { UnifiedPlansPageClient } from '@/features/plans/components/unified-plans-page-client';

export const metadata: Metadata = {
  title: 'Unified Plans | FitLife AI',
  description: 'Generate and manage your synchronized meal and training plans'
};

async function getPlansData(userId: string) {
  // Get active training program
  const trainingProgram = await dbSafe(
    () =>
      prisma.trainingProgram.findFirst({
        where: { userId, status: 'active' },
        include: { sessions: { orderBy: { scheduledDate: 'asc' }, take: 7 } }
      }),
    null
  );

  // Get latest meal plan
  const mealPlan = await dbSafe(
    () =>
      prisma.mealPlan.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { meals: { orderBy: [{ dayNumber: 'asc' }, { mealNumber: 'asc' }], take: 7 } }
      }),
    null
  );

  // Get user profile
  const user = await dbSafe(
    () => prisma.user.findUnique({ where: { id: userId }, include: { profile: true } }),
    null
  );

  // Get recent progress logs
  const progressLogs = await dbSafe(
    () =>
      prisma.progressLog.findMany({ where: { userId }, orderBy: { loggedAt: 'desc' }, take: 4 }),
    []
  );

  // Check if plans are synchronized
  const hasBothPlans = !!trainingProgram && !!mealPlan;
  const areSynchronized = !!(
    hasBothPlans && mealPlan.notes?.includes('Synchronized with training program')
  );

  return {
    trainingProgram,
    mealPlan,
    user,
    progressLogs,
    hasBothPlans,
    areSynchronized
  };
}

export default async function UnifiedPlansPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/sign-in');
  }

  const data = await getPlansData(session.user.id);

  return <UnifiedPlansPageClient {...data} />;
}
