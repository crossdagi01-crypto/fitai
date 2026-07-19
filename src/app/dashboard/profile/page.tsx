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

  let user = null;
  let profile = null;

  try {
    const [dbUser, dbProfile] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, email: true, plan: true }
      }),
      prisma.userProfile.findUnique({
        where: { userId: session.user.id }
      })
    ]);
    user = dbUser;
    profile = dbProfile;
  } catch (err) {
    console.error('[PROFILE_DB_ERROR]', err);
  }

  if (!user) {
    user = {
      name: session.user.name ?? 'User',
      email: session.user.email,
      plan: 'FREE'
    } as any;
  }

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
