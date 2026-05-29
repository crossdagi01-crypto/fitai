// FitLife AI — Main dashboard redirect
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/auth/sign-in');
  }

  const role = session.user.role;
  if (role === 'ADMIN') {
    redirect('/dashboard/admin');
  } else if (role === 'PARTNER') {
    redirect('/dashboard/partner');
  } else {
    redirect('/dashboard/overview');
  }
}
