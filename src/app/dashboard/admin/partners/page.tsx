import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminPartnerManagement } from '@/features/admin/components/admin-partner-management';

export const metadata: Metadata = {
  title: 'Partners — Admin FitLife AI'
};

export default async function AdminPartnersPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminPartnerManagement />
    </PageContainer>
  );
}
