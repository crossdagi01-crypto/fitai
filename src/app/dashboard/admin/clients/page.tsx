import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AdminClientManagement } from '@/features/admin/components/admin-client-management';

export const metadata: Metadata = {
  title: 'Clients — Admin | FitLife AI',
  description: 'Manage all platform clients'
};

export default async function AdminClientsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  const clients = await prisma.user.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    include: {
      profile: {
        select: {
          goal: true,
          onboardingComplete: true,
          currentStreak: true,
          totalWorkouts: true,
          lastWorkoutAt: true
        }
      }
    }
  });

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Client Management</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            {clients.length.toLocaleString()} total clients on the platform
          </p>
        </div>
        <AdminClientManagement
          clients={clients.map((u) => ({
            id: u.id,
            name: u.name ?? 'Unknown',
            email: u.email,
            plan: u.plan,
            role: u.role,
            goal: u.profile?.goal ?? null,
            onboardingComplete: u.profile?.onboardingComplete ?? false,
            currentStreak: u.profile?.currentStreak ?? 0,
            totalWorkouts: u.profile?.totalWorkouts ?? 0,
            lastWorkoutAt: u.profile?.lastWorkoutAt?.toISOString() ?? null,
            createdAt: u.createdAt.toISOString()
          }))}
        />
      </div>
    </PageContainer>
  );
}
