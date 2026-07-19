import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect('/auth/sign-in');
  }

  const role = session.user.role;
  if (role === 'ADMIN') {
    redirect('/dashboard/admin');
  }

  // Check if they are a partner in the DB to override stale session
  const partner = await dbSafe(
    () =>
      prisma.partner.findUnique({
        where: { userId: session.user.id },
        select: { id: true }
      }),
    null
  );

  if (role === 'PARTNER' || partner) {
    redirect('/dashboard/partner');
  } else {
    redirect('/dashboard/overview');
  }
}
