'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CustomIcons } from '@/components/custom-icons';
import { cn } from '@/lib/utils';
import { InteractiveGridPattern } from './interactive-grid';

export default function ForgotPasswordView() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to send reset email');
        return;
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className='relative flex min-h-screen flex-col items-center justify-center overflow-hidden md:grid lg:max-w-none lg:grid-cols-2 lg:px-0 bg-[#0A0A0F]'>
      {/* Left panel — brand */}
      <div className='relative hidden h-full flex-col p-10 lg:flex dark:border-r border-white/10'>
        <div className='absolute inset-0 bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7]' />
        <InteractiveGridPattern
          className={cn(
            'mask-[radial-gradient(400px_circle_at_center,white,transparent)]',
            'inset-x-0 inset-y-[0%] h-full skew-y-12 opacity-30'
          )}
        />
        <div className='relative z-20 flex items-center gap-3 text-white'>
          <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm'>
            <CustomIcons.Strength size={24} />
          </div>
          <span className='text-xl font-bold tracking-tight'>FitLife AI</span>
        </div>
        <div className='relative z-20 mt-auto'>
          <p className='text-2xl leading-relaxed font-medium text-white'>
            Recover your account and get back to your fitness journey.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className='flex flex-col gap-6 p-8 lg:p-12'>
        <div className='flex flex-col gap-2'>
          <h1 className='text-2xl font-bold'>Reset Password</h1>
          <p className='text-sm text-muted-foreground'>
            Enter your email address and we'll send you a password reset link.
          </p>
        </div>

        {submitted ? (
          <div className='rounded-lg bg-green-500/10 border border-green-500/20 p-4 space-y-3'>
            <p className='font-medium text-green-600'>Check your email</p>
            <p className='text-sm text-green-600/80'>
              We've sent a password reset link to your email. Click the link to reset your password.
            </p>
            <Link
              href='/auth/sign-in'
              className='text-sm text-green-600 hover:underline inline-block'
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div className='space-y-2'>
              <label htmlFor='email' className='text-sm font-medium'>
                Email Address
              </label>
              <input
                id='email'
                name='email'
                type='email'
                placeholder='you@example.com'
                required
                disabled={isPending}
                className='w-full px-3 py-2 border border-input rounded-md bg-background text-sm disabled:opacity-50'
              />
            </div>

            {error && (
              <div className='rounded-lg bg-red-500/10 border border-red-500/20 p-3'>
                <p className='text-sm text-red-600'>{error}</p>
              </div>
            )}

            <button
              type='submit'
              disabled={isPending}
              className='w-full px-4 py-2 bg-primary text-primary-foreground rounded-md font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors'
            >
              {isPending ? 'Sending...' : 'Send Reset Link'}
            </button>

            <div className='flex gap-1 text-xs text-muted-foreground'>
              <span>Remember your password?</span>
              <Link href='/auth/sign-in' className='text-primary hover:underline'>
                Sign In
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
