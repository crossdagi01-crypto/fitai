'use client';

import { useSearchParams } from 'next/navigation';
import ResetPasswordView from '@/features/auth/components/reset-password-view';

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  if (!token || !email) {
    return (
      <div className='flex min-h-screen items-center justify-center'>
        <div className='text-center space-y-4'>
          <h1 className='text-2xl font-bold'>Invalid Reset Link</h1>
          <p className='text-muted-foreground'>
            The password reset link is missing required parameters.
          </p>
          <a href='/auth/forgot-password' className='text-primary hover:underline'>
            Request a new reset link
          </a>
        </div>
      </div>
    );
  }

  return <ResetPasswordView token={token} email={email} />;
}
