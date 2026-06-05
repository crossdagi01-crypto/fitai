import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminUserDeepDive } from '@/features/admin/components/admin-user-deep-dive';

export const metadata: Metadata = {
  title: 'Client Detail — Admin FitLife AI'
};

export default async function AdminUserDetailPage({
  params
}: {
  params: Promise<{ userId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  const { userId } = await params;

  return (
    <PageContainer>
      <div className='mb-4'>
        <Link
          href='/dashboard/admin/clients'
          className='text-sm text-muted-foreground hover:text-foreground'
        >
          ← Back to Clients
        </Link>
      </div>
      <AdminUserDeepDive userId={userId} />
    </PageContainer>
  );
}
