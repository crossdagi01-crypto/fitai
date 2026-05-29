import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminNotificationsClient } from '@/features/admin/components/admin-notifications-client';

export const metadata: Metadata = {
  title: 'Alert Dispatcher — Admin FitLife AI',
  description: 'Broadcast system alerts and targeted notifications to users'
};

export default async function AdminNotificationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminNotificationsClient />
    </PageContainer>
  );
}
