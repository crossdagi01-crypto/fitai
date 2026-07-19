import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { PartnerApplyForm } from '@/features/partner/components/partner-apply-form';

export const metadata = { title: 'Partner Application | FitLife AI' };

export default async function PartnerApplyPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await prisma.partner.findUnique({
    where: { userId: session.user.id }
  });

  if (partner || session.user.role === 'PARTNER') {
    redirect('/dashboard/partner');
  }

  // Check for existing application
  const existingApp = await prisma.partnerApplication.findFirst({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' }
  });

  if (existingApp?.status === 'pending') {
    return (
      <div className='container max-w-lg mx-auto py-12 text-center space-y-4'>
        <div className='text-5xl'>⏳</div>
        <h1 className='text-2xl font-bold'>Application Under Review</h1>
        <p className='text-muted-foreground'>
          Your application was submitted on {new Date(existingApp.createdAt).toLocaleDateString()}.
          We&apos;ll notify you within 3-5 business days.
        </p>
      </div>
    );
  }

  return (
    <div className='container py-8'>
      <PartnerApplyForm />
    </div>
  );
}
