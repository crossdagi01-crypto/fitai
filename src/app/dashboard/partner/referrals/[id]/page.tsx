import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { partnerReferralDetailQueryOptions } from '@/features/partner/api/queries';
import { ReferralDetailClient } from '@/features/partner/components/referral-detail-client';
import { Suspense } from 'react';
import type { Metadata } from 'next';

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = {
  title: 'Client Deep-Dive — Partner Hub | FitLife AI',
  description: 'Detailed client analytics and tracking metrics'
};

function ReferralDetailSkeleton() {
  return (
    <div className='space-y-6 animate-pulse'>
      <div className='flex items-center gap-3'>
        <div className='h-9 w-9 bg-muted rounded-xl' />
        <div className='space-y-1'>
          <div className='h-6 w-36 bg-muted rounded-lg' />
          <div className='h-4 w-48 bg-muted rounded-lg' />
        </div>
      </div>
      <div className='grid gap-4 md:grid-cols-3'>
        <div className='h-48 bg-muted rounded-xl' />
        <div className='md:col-span-2 h-48 bg-muted rounded-xl' />
      </div>
      <div className='h-8 w-48 bg-muted rounded-lg mt-8' />
      <div className='h-64 bg-muted rounded-xl' />
    </div>
  );
}

export default async function ReferralDetailPage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await prisma.partner.findUnique({
    where: { userId: session.user.id }
  });

  const isPartner = partner || session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    redirect('/dashboard/overview');
  }

  const { id } = await params;
  const queryClient = getQueryClient();

  // Prefetch referral details on the server
  await queryClient.prefetchQuery(partnerReferralDetailQueryOptions(id, session.user.id));

  return (
    <PageContainer>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Suspense fallback={<ReferralDetailSkeleton />}>
          <ReferralDetailClient referralId={id} />
        </Suspense>
      </HydrationBoundary>
    </PageContainer>
  );
}
