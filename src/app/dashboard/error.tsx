'use client';

export default function DashboardError({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className='flex min-h-[60vh] items-center justify-center p-6'>
      <section className='w-full max-w-md space-y-4 rounded-xl border bg-card p-6 text-center shadow-sm'>
        <h1 className='text-xl font-semibold'>Dashboard unavailable</h1>
        <p className='text-sm text-muted-foreground'>
          We could not load your dashboard right now. Your data is safe—please try again.
        </p>
        <button
          type='button'
          onClick={reset}
          className='rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground'
        >
          Try again
        </button>
      </section>
    </main>
  );
}
