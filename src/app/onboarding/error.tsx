'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import Link from 'next/link';

export default function OnboardingError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    console.error('[OnboardingError]', error);
  }, [error]);

  return (
    <div className='flex min-h-screen items-center justify-center p-6'>
      <section className='w-full max-w-md space-y-5 rounded-xl border bg-card p-8 text-center shadow-sm'>
        <p className='text-sm font-medium text-primary'>FitLife AI</p>
        <h2 className='text-xl font-bold'>Onboarding Error</h2>
        <p className='text-sm text-muted-foreground'>
          We could not load the onboarding flow. This might be a temporary issue.
        </p>
        {error.digest && <p className='text-xs text-muted-foreground'>Reference: {error.digest}</p>}
        <div className='flex flex-col justify-center gap-3 sm:flex-row'>
          <button
            type='button'
            onClick={reset}
            className='rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
          >
            Try again
          </button>
          <Link href='/' className='rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted'>
            Go home
          </Link>
        </div>
      </section>
    </div>
  );
}
