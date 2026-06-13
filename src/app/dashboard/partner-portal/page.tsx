import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import PartnerPortalClient from '@/features/partner/components/partner-portal-client';

export const metadata = {
  title: 'Partner Portal — FitLife AI',
  description: 'Manage your verified Gym or Cafe profile and offerings'
};

export default async function PartnerPortalPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const role = session.user.role;
  if (role !== 'GYM' && role !== 'CAFE') {
    return (
      <PageContainer>
        <div className='flex flex-col items-center justify-center py-20 text-center gap-4'>
          <h1 className='text-2xl font-bold text-red-500'>Access Denied</h1>
          <p className='text-muted-foreground text-sm max-w-sm'>
            This dashboard is restricted to verified Gyms and Cafes. Your role is: {role}.
          </p>
        </div>
      </PageContainer>
    );
  }

  let profile = null;
  if (role === 'GYM') {
    profile = await prisma.gym.findUnique({
      where: { userId: session.user.id }
    });
  } else {
    profile = await prisma.foodProvider.findUnique({
      where: { userId: session.user.id }
    });
  }

  if (!profile) {
    return (
      <PageContainer>
        <div className='flex flex-col items-center justify-center py-20 text-center gap-4'>
          <h1 className='text-2xl font-bold text-amber-500'>Profile Not Linked</h1>
          <p className='text-muted-foreground text-sm max-w-sm'>
            An admin has approved your account, but your verified business profile was not
            successfully linked. Please contact support.
          </p>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer pageTitle={`${role === 'GYM' ? 'Gym' : 'Cafe'} Partner Dashboard`}>
      <PartnerPortalClient initialProfile={JSON.parse(JSON.stringify(profile))} role={role} />
    </PageContainer>
  );
}
