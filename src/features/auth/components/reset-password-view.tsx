'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CustomIcons } from '@/components/custom-icons';
import { cn } from '@/lib/utils';
import { InteractiveGridPattern } from './interactive-grid';
import { useRouter } from 'next/navigation';

interface ResetPasswordViewProps {
  token: string;
  email: string;
}

export default function ResetPasswordView({ token, email }: ResetPasswordViewProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setIsPending(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to reset password');
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/auth/sign-in');
      }, 2000);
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
            Create a strong password to secure your account.
          </p>
        </div>
      </div>

      {/* Right panel — form */}
      <div className='flex flex-col gap-6 p-8 lg:p-12'>
        <div className='flex flex-col gap-2'>
          <h1 className='text-2xl font-bold'>Create New Password</h1>
          <p className='text-sm text-muted-foreground'>Enter a new password for {email}</p>
        </div>

        {success ? (
          <div className='rounded-lg bg-green-500/10 border border-green-500/20 p-4 space-y-3'>
            <p className='font-medium text-green-600'>Password reset successful</p>
            <p className='text-sm text-green-600/80'>Redirecting to sign in...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div className='space-y-2'>
              <label htmlFor='password' className='text-sm font-medium'>
                New Password
              </label>
              <input
                id='password'
                name='password'
                type='password'
                placeholder='••••••••'
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isPending}
                className='w-full px-3 py-2 border border-input rounded-md bg-background text-sm disabled:opacity-50'
              />
              <p className='text-xs text-muted-foreground'>At least 8 characters</p>
            </div>

            <div className='space-y-2'>
              <label htmlFor='confirm' className='text-sm font-medium'>
                Confirm Password
              </label>
              <input
                id='confirm'
                name='confirm'
                type='password'
                placeholder='••••••••'
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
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
              {isPending ? 'Resetting...' : 'Reset Password'}
            </button>

            <div className='flex gap-1 text-xs text-muted-foreground'>
              <span>Don't have the link?</span>
              <Link href='/auth/forgot-password' className='text-primary hover:underline'>
                Request again
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
