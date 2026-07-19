'use client';

import * as Sentry from '@sentry/nextjs';
import Link from 'next/link';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang='en'>
      <body className='bg-background text-foreground'>
        <main className='flex min-h-screen items-center justify-center p-6'>
          <section className='w-full max-w-md space-y-5 rounded-xl border bg-card p-8 text-center shadow-sm'>
            <p className='text-sm font-medium text-primary'>FitLife AI</p>
            <h1 className='text-2xl font-bold'>Something went wrong</h1>
            <p className='text-sm text-muted-foreground'>
              We could not load this page. Please try again, or return to the homepage.
            </p>
            <div className='flex flex-col justify-center gap-3 sm:flex-row'>
              <button
                type='button'
                onClick={reset}
                className='rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
              >
                Try again
              </button>
              <Link
                href='/'
                className='rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted'
              >
                Go home
              </Link>
            </div>
            {error.digest && (
              <p className='text-xs text-muted-foreground'>Reference: {error.digest}</p>
            )}
          </section>
        </main>
      </body>
    </html>
  );
}
