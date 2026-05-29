import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { ProfilePageClient } from '@/features/profile/components/profile-view-page';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profile & Goals — FitLife AI',
  description: 'Manage your fitness profile and goals'
};

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const [user, profile] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, plan: true }
    }),
    prisma.userProfile.findUnique({
      where: { userId: session.user.id }
    })
  ]);

  if (!user) redirect('/auth/sign-in');

  return (
    <PageContainer>
      <ProfilePageClient
        profile={{
          name: user.name ?? '',
          email: user.email,
          weightKg: profile?.weightKg ?? null,
          heightCm: profile?.heightCm ?? null,
          targetWeightKg: profile?.targetWeightKg ?? null,
          goal: profile?.goal ?? 'HEALTHY',
          activityLevel: profile?.activityLevel ?? 'MODERATELY_ACTIVE',
          daysPerWeek: profile?.trainingDaysPerWeek ?? 4,
          currentStreak: profile?.currentStreak ?? 0,
          totalWorkouts: profile?.totalWorkouts ?? 0,
          plan: user.plan
        }}
      />
    </PageContainer>
  );
}
