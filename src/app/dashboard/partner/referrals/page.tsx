import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { PartnerReferralsTable } from '@/features/partner/components/partner-referrals-table';

export const metadata: Metadata = {
  title: 'Referrals — Partner Hub | FitLife AI',
  description: 'Track all of your referred clients'
};

export default async function PartnerReferralsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await prisma.partner.findUnique({
    where: { userId: session.user.id },
    include: {
      referrals: {
        include: {
          user: { select: { name: true, email: true, plan: true, createdAt: true } },
          commissions: { select: { amount: true, status: true } }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  const isPartner = partner || session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    redirect('/dashboard/overview');
  }

  if (!partner) redirect('/dashboard/partner');

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>My Referrals</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            {partner.referrals.length} total referred clients
          </p>
        </div>
        <PartnerReferralsTable
          referrals={partner.referrals.map((r) => ({
            id: r.id,
            userName: r.user.name ?? 'Unknown',
            userEmail: r.user.email,
            userPlan: r.user.plan,
            userJoinedAt: r.user.createdAt.toISOString(),
            status: r.status,
            totalCommission:
              Math.round(r.commissions.reduce((s, c) => s + c.amount, 0) * 100) / 100,
            paidCommission:
              Math.round(
                r.commissions.filter((c) => c.status === 'PAID').reduce((s, c) => s + c.amount, 0) *
                  100
              ) / 100,
            createdAt: r.createdAt.toISOString(),
            ltv: Math.round(r.ltv * 100) / 100,
            engagementScore: r.engagementScore,
            shareProgressConsent: r.shareProgressConsent
          }))}
        />
      </div>
    </PageContainer>
  );
}
