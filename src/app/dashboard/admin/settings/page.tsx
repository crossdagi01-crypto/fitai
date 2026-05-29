import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminAiConfigPanel } from '@/features/admin/components/admin-ai-config-panel';

export const metadata: Metadata = {
  title: 'AI Config — Admin FitLife AI'
};

export default async function AdminSettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminAiConfigPanel />
    </PageContainer>
  );
}
