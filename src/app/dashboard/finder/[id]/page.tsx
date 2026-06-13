import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect, notFound } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { WellnessDetailClient } from '@/features/locations/components/wellness-detail-client';

export const metadata = {
  title: 'Business Overview — FitLife AI',
  description: 'View offerings, amenities, macro food menu, and contact information.'
};

interface FinderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function FinderDetailPage({ params }: FinderDetailPageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const { id } = await params;

  // 1. Try to find location as a Gym
  let gym = null;
  let cafe = null;

  gym = await prisma.gym.findUnique({
    where: { id }
  });

  if (!gym) {
    // 2. Try to find location as a Food Provider
    cafe = await prisma.foodProvider.findUnique({
      where: { id }
    });
  }

  if (!gym && !cafe) {
    notFound();
  }

  // Get current user selections for binding states
  const profile = await prisma.userProfile.findUnique({
    where: { userId: session.user.id },
    select: { selectedGymId: true, selectedFoodProviderId: true }
  });

  const selectedGymId = profile?.selectedGymId || null;
  const selectedFoodProviderId = profile?.selectedFoodProviderId || null;

  const type = gym ? 'GYM' : 'CAFE';
  const data = gym || cafe;

  return (
    <PageContainer pageTitle={`${data?.name} — Details`}>
      <WellnessDetailClient
        id={id}
        type={type}
        data={JSON.parse(JSON.stringify(data))}
        initialGymId={selectedGymId}
        initialFoodId={selectedFoodProviderId}
      />
    </PageContainer>
  );
}
