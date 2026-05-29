import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { ExerciseContentManager } from '@/features/admin/components/exercise-content-manager';

export const metadata: Metadata = {
  title: 'Exercise Content — Admin | FitLife AI',
  description: 'Manage the exercise library used for AI training plan generation'
};

export default async function AdminExerciseContentPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <ExerciseContentManager />
    </PageContainer>
  );
}
