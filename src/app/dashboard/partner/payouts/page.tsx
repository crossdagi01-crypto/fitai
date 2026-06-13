import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Metadata } from 'next';
import { PartnerPayoutClient } from '@/features/partner/components/partner-payout-client';

export const metadata: Metadata = {
  title: 'Payouts — Partner Hub | FitLife AI',
  description: 'Payout settings and payment history'
};

export default async function PartnerPayoutsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await prisma.partner.findUnique({
    where: { userId: session.user.id },
    include: {
      commissions: {
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  const isPartner = partner || session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    redirect('/dashboard/overview');
  }

  if (!partner) redirect('/dashboard/partner');

  const pendingAmount = partner.commissions
    .filter((c) => c.status === 'PENDING')
    .reduce((s, c) => s + c.amount, 0);

  const paidHistory = partner.commissions.filter((c) => c.status === 'PAID');

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Payouts</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Manage your payout method and view payment history
          </p>
        </div>

        <PartnerPayoutClient
          partnerId={partner.id}
          partnerTier={partner.tier}
          pendingAmount={pendingAmount}
          payoutMethod={partner.payoutMethod ?? null}
          payoutDetails={partner.payoutDetails as any}
          paidHistory={paidHistory.map((c) => ({
            id: c.id,
            amount: c.amount,
            month: c.month,
            paidAt: c.paidAt?.toISOString() ?? null,
            transferId: c.stripePayoutId ?? null
          }))}
        />
      </div>
    </PageContainer>
  );
}
