import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import type { Metadata } from 'next';
import { WellnessExplorerClient } from '@/features/locations/components/wellness-explorer-client';
import { Suspense } from 'react';
import { IconLoader } from '@tabler/icons-react';

export const metadata: Metadata = {
  title: 'Wellness Map Explorer — FitLife AI',
  description: 'Discover premium gyms and healthy clean-eating cafes near you.'
};

export default async function WellnessFinderPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  return (
    <PageContainer>
      <Suspense
        fallback={
          <div className='flex flex-col items-center justify-center min-h-[400px] gap-3'>
            <IconLoader className='h-8 w-8 animate-spin text-primary' />
            <p className='text-sm text-muted-foreground'>Loading explorer environment...</p>
          </div>
        }
      >
        <WellnessExplorerClient />
      </Suspense>
    </PageContainer>
  );
}
