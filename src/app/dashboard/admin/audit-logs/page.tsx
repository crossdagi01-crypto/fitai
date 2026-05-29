import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminAuditLogViewer } from '@/features/admin/components/admin-audit-log-viewer';

export const metadata: Metadata = {
  title: 'Audit Log — Admin FitLife AI'
};

export default async function AdminAuditLogsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <AdminAuditLogViewer />
    </PageContainer>
  );
}
