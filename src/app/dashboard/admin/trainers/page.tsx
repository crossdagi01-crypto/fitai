import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminTrainersClient } from '@/features/admin/components/admin-trainers-client';

export const metadata: Metadata = {
  title: 'Trainers Registry — Admin FitLife AI',
  description: 'Manage personal trainers split settings, wallet logs, and payouts.'
};

export default async function AdminTrainersPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminTrainersClient />
    </PageContainer>
  );
}
