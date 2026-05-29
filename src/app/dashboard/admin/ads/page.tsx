import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminAdsClient } from '@/features/admin/components/admin-ads-client';

export const metadata: Metadata = {
  title: 'Ads Manager — Admin FitLife AI',
  description: 'Manage advertisement campaigns for subscription tiers'
};

export default async function AdminAdsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminAdsClient />
    </PageContainer>
  );
}
