import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { AchievementsClient } from '@/features/overview/components/achievements-client';

export const metadata: Metadata = {
  title: 'Achievements — FitLife AI',
  description: 'Your XP level, badges, and leaderboard rankings'
};

export default async function AchievementsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  return (
    <PageContainer>
      <AchievementsClient />
    </PageContainer>
  );
}
