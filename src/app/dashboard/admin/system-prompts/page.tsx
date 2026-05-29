import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { SystemPromptManager } from '@/features/admin/components/system-prompt-manager';

export const metadata: Metadata = {
  title: 'System Prompts — Admin | FitLife AI',
  description: 'Manage AI system prompts by category, country and user segment'
};

export default async function AdminSystemPromptsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');
  if (session.user.role !== 'ADMIN') redirect('/dashboard/overview');

  return (
    <PageContainer>
      <SystemPromptManager />
    </PageContainer>
  );
}
