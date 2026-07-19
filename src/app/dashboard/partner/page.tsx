import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { partnerDashboardQueryOptions } from '@/features/partner/api/queries';
import { PartnerDashboardClient } from '@/features/partner/components/partner-dashboard-client';
import { PartnerApplyForm } from '@/features/partner/components/partner-apply-form';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CustomIcons } from '@/components/custom-icons';
import { Badge } from '@/components/ui/badge';

export const metadata: Metadata = {
  title: 'Partner Hub — FitLife AI',
  description: 'Track your referrals, commissions, and payouts'
};

function PartnerDashboardSkeleton() {
  return (
    <div className='space-y-6 animate-pulse'>
      <div className='flex justify-between items-center'>
        <div className='h-8 w-48 bg-muted rounded-lg' />
        <div className='h-10 w-36 bg-muted rounded-xl' />
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <div className='md:col-span-2 h-32 bg-muted rounded-xl' />
        <div className='h-32 bg-muted rounded-xl' />
      </div>
      <div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className='h-24 bg-muted rounded-xl' />
        ))}
      </div>
      <div className='grid gap-6 lg:grid-cols-3'>
        <div className='lg:col-span-2 h-[280px] bg-muted rounded-xl' />
        <div className='h-[280px] bg-muted rounded-xl' />
      </div>
      <div className='h-64 bg-muted rounded-xl' />
    </div>
  );
}

export default async function PartnerPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await dbSafe(
    () =>
      prisma.partner.findUnique({
        where: { userId: session.user.id }
      }),
    null,
    'partner/findPartner'
  );

  // If user has a partner record but their role is not set to PARTNER in the DB, auto-update it
  if (partner && session.user.role !== 'PARTNER' && session.user.role !== 'ADMIN') {
    await dbSafe(
      () =>
        prisma.user.update({
          where: { id: session.user.id },
          data: { role: 'PARTNER' }
        }),
      null,
      'partner/updateRole'
    );
  }

  // Non-partner users (excluding ADMINs who have a partner account): show apply form
  if (!partner && session.user.role !== 'PARTNER' && session.user.role !== 'ADMIN') {
    // Check if they have a pending application
    const existingApplication = await prisma.partnerApplication
      .findFirst({
        where: { userId: session.user.id },
        orderBy: { createdAt: 'desc' }
      })
      .catch(() => null);

    if (existingApplication?.status === 'pending') {
      return (
        <PageContainer>
          <div className='flex flex-col items-center justify-center py-20 text-center gap-4'>
            <CustomIcons.Referral size={64} className='text-amber-500' />
            <h1 className='text-2xl font-bold'>Application Under Review</h1>
            <Badge variant='secondary' className='text-sm px-4 py-1'>
              Pending Review
            </Badge>
            <p className='text-muted-foreground text-sm max-w-xs'>
              Your partner application is being reviewed. We&apos;ll notify you within 3-5 business
              days.
            </p>
          </div>
        </PageContainer>
      );
    }

    return (
      <PageContainer>
        <PartnerApplyForm />
      </PageContainer>
    );
  }

  if (!partner) {
    return (
      <PageContainer>
        <div className='flex flex-col items-center justify-center py-20 text-center gap-4'>
          <CustomIcons.Referral size={64} className='text-muted-foreground' />
          <h1 className='text-2xl font-bold'>Partner Account Not Set Up</h1>
          <p className='text-muted-foreground text-sm max-w-xs'>
            Contact support to set up your partner account and get your referral link.
          </p>
        </div>
      </PageContainer>
    );
  }

  const queryClient = getQueryClient();

  // Prefetch data on the server
  await queryClient.prefetchQuery(partnerDashboardQueryOptions(session.user.id));

  return (
    <PageContainer>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={<PartnerDashboardSkeleton />}>
          <PartnerDashboardClient />
        </Suspense>
      </HydrationBoundary>
    </PageContainer>
  );
}
