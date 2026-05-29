import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { MealContentManager } from '@/features/admin/components/meal-content-manager';

export const metadata: Metadata = {
  title: 'Meal Content — Admin | FitLife AI',
  description: 'Manage the recipe database used for AI meal plan generation'
};

export default async function AdminMealContentPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <MealContentManager />
    </PageContainer>
  );
}
