import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminLocationsClient } from '@/features/admin/components/admin-locations-client';

export const metadata: Metadata = {
  title: 'Locations Directory — Admin FitLife AI',
  description: 'Manage gyms, fitness hubs, and clean eating cafe registry.'
};

export default async function AdminLocationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminLocationsClient />
    </PageContainer>
  );
}
