import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { HabitsCheckinCard } from '@/features/overview/components/habits-checkin-card';
import { ChallengesCard } from '@/features/overview/components/challenges-card';
import { GamificationCard } from '@/features/overview/components/gamification-card';
import { HabitsHistoryClient } from '@/features/overview/components/habits-history-client';

export const metadata: Metadata = {
  title: 'Daily Habits — FitLife AI',
  description: 'Track your daily habits, check-ins, and challenges'
};

export default async function HabitsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Daily Habits & Check-ins</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Track your wellness, complete challenges, and earn XP
          </p>
        </div>

        <div className='grid gap-6 lg:grid-cols-3'>
          {/* Left column: check-in + history */}
          <div className='space-y-6 lg:col-span-2'>
            <HabitsCheckinCard />
            <HabitsHistoryClient />
          </div>

          {/* Right column: gamification + challenges */}
          <div className='space-y-6'>
            <GamificationCard />
            <ChallengesCard />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
