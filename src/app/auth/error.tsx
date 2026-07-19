'use client';

import Link from 'next/link';

export default function AuthError({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className='flex min-h-screen items-center justify-center p-6'>
      <section className='w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-center shadow-sm'>
        <h1 className='text-xl font-semibold'>Authentication unavailable</h1>
        <p className='text-sm text-muted-foreground'>
          We could not load the authentication page. Please try again.
        </p>
        <div className='flex justify-center gap-3'>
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
    </main>
  );
}
