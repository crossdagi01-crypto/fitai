import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AdminPartnerApplications } from '@/features/admin/components/admin-partner-applications';

export const metadata = { title: 'Partner Applications | Admin' };

export default async function AdminPartnerApplicationsPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    redirect('/dashboard');
  }

  return (
    <div className='container py-6'>
      <AdminPartnerApplications />
    </div>
  );
}
