import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { BillingPageClient } from '@/features/billing/components/billing-page-client';
import type { Metadata } from 'next';
import { PLAN_PRICING } from '@/lib/pricing';

export const metadata: Metadata = {
  title: 'Billing — FitLife AI',
  description: 'Manage your FitLife AI subscription'
};

export default async function BillingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const user = await dbSafe(
    () =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { plan: true, name: true, email: true }
      }),
    null
  );

  return (
    <PageContainer>
      <BillingPageClient
        currentPlan={user?.plan ?? 'FREE'}
        plans={Object.entries(PLAN_PRICING).map(([key, p]) => ({
          key,
          name: p.name,
          price: p.usdPrice,
          etbPrice: p.etbPrice,
          features: [...p.features]
        }))}
      />
    </PageContainer>
  );
}
