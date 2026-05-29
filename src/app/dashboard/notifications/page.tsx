import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { NotificationsClient } from '@/features/notifications/components/notifications-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Notifications — FitLife AI',
  description: 'View your activity feed and streaks logs updates'
};

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  return (
    <PageContainer>
      <NotificationsClient />
    </PageContainer>
  );
}
