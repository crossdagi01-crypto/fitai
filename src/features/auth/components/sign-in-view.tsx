'use client';

import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Smartphone, Download } from 'lucide-react';
import { InteractiveGridPattern } from './interactive-grid';

export default function SignInViewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // PWA Prompt inside sign-in view
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [userAgentInfo, setUserAgentInfo] = useState({
    isiOS: false,
    isSafari: false,
    isMac: false
  });

  useEffect(() => {
    setIsStandalone(window.matchMedia('(display-mode: standalone)').matches);

    const ua = navigator.userAgent;
    const isiOS = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    setUserAgentInfo({ isiOS, isSafari, isMac });

    const handleBeforePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforePrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforePrompt);
  }, []);

  const handlePWAInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      if (userAgentInfo.isiOS) {
        alert("Safari iOS: Tap the Share button at the bottom ➔ select 'Add to Home Screen'.");
      } else if (userAgentInfo.isMac && userAgentInfo.isSafari) {
        alert("Safari macOS: Click the Share button top right ➔ select 'Add to Dock'.");
      } else {
        alert(
          'Desktop / Android: Click the Install icon in the browser address bar (top right) or options menu.'
        );
      }
    }
  };

  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false
    });

    if (result?.error) {
      setError('Invalid email or password. Please try again.');
      setLoading(false);
    } else {
      window.location.href = callbackUrl;
    }
  };

  const handleGoogle = () => {
    signIn('google', { callbackUrl });
  };

  return (
    <div className='relative flex min-h-screen flex-col items-center justify-center overflow-hidden md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      {/* Left panel — brand */}
      <div className='relative hidden h-full flex-col p-10 lg:flex dark:border-r'>
        <div className='absolute inset-0 bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7]' />
        <InteractiveGridPattern
          className={cn(
            'mask-[radial-gradient(400px_circle_at_center,white,transparent)]',
            'inset-x-0 inset-y-[0%] h-full skew-y-12 opacity-30'
          )}
        />
        {/* Logo */}
        <div className='relative z-20 flex items-center gap-3 text-white'>
          <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm'>
            <CustomIcons.Strength size={24} />
          </div>
          <span className='text-xl font-bold tracking-tight'>FitLife AI</span>
        </div>

        {/* Hero copy */}
        <div className='relative z-20 mt-auto'>
          <blockquote className='space-y-4'>
            <p className='text-2xl leading-relaxed font-medium text-white'>
              &ldquo;Lost 18kg in 4 months. Coach Sarah&apos;s personalized meal plan and training
              program changed everything for me.&rdquo;
            </p>
            <footer className='text-white/70 text-sm'>
              — Dawit M., Addis Ababa · Weight Loss Goal ✓
            </footer>
          </blockquote>
          <div className='mt-8 flex gap-6'>
            <div className='text-white'>
              <div className='text-2xl font-bold'>2,847</div>
              <div className='text-white/60 text-sm'>Active clients</div>
            </div>
            <div className='text-white'>
              <div className='text-2xl font-bold'>94%</div>
              <div className='text-white/60 text-sm'>Goal achievement rate</div>
            </div>
            <div className='text-white'>
              <div className='text-2xl font-bold'>4.9</div>
              <div className='text-white/60 text-sm'>Average rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className='flex h-full items-center justify-center p-4 lg:p-8'>
        <div className='flex w-full max-w-sm flex-col items-center justify-center space-y-6'>
          {/* Mobile logo */}
          <div className='flex items-center gap-2 lg:hidden'>
            <CustomIcons.Strength size={24} />
            <span className='text-xl font-bold'>FitLife AI</span>
          </div>

          {/* Inline PWA Install Callout */}
          {!isStandalone && deferredPrompt && (
            <button
              type='button'
              onClick={handlePWAInstall}
              className='w-full flex items-center justify-between gap-3 text-xs bg-gradient-to-r from-primary/15 via-purple-500/5 to-transparent border border-primary/20 hover:border-primary/40 rounded-2xl p-3.5 text-left transition-all duration-300 group shadow-md'
            >
              <div className='flex gap-2.5 items-center'>
                <div className='p-2 bg-primary/10 rounded-xl border border-primary/20 text-primary group-hover:scale-105 transition-transform'>
                  <Smartphone size={16} className='stroke-[2.5]' />
                </div>
                <div>
                  <h4 className='font-black text-white uppercase tracking-tight text-[10px]'>
                    Install FitLife AI App
                  </h4>
                  <p className='text-[9px] text-muted-foreground font-semibold leading-relaxed mt-0.5'>
                    Instant homescreen launch & offline access
                  </p>
                </div>
              </div>
              <Download
                size={14}
                className='text-primary group-hover:translate-y-0.5 transition-transform'
              />
            </button>
          )}

          <div className='text-center'>
            <h1 className='text-2xl font-bold tracking-tight'>Welcome back</h1>
            <p className='text-muted-foreground mt-1 text-sm'>
              Sign in to access your fitness dashboard
            </p>
          </div>

          {/* Google OAuth */}
          <Button variant='outline' className='w-full' onClick={handleGoogle} type='button'>
            <svg className='mr-2 h-4 w-4' viewBox='0 0 24 24'>
              <path
                d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z'
                fill='#4285F4'
              />
              <path
                d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
                fill='#34A853'
              />
              <path
                d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'
                fill='#FBBC05'
              />
              <path
                d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
                fill='#EA4335'
              />
            </svg>
            Continue with Google
          </Button>

          <div className='flex w-full items-center gap-3'>
            <div className='bg-border h-px flex-1' />
            <span className='text-muted-foreground text-xs uppercase'>or</span>
            <div className='bg-border h-px flex-1' />
          </div>

          {/* Email/password form */}
          <form onSubmit={handleCredentials} className='w-full space-y-4'>
            <div className='space-y-1'>
              <Label htmlFor='email'>Email address</Label>
              <Input
                id='email'
                type='email'
                placeholder='alex@example.com'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className='space-y-1'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='password'>Password</Label>
                <Link
                  href='/auth/forgot-password'
                  className='text-muted-foreground hover:text-primary text-xs underline-offset-4 hover:underline'
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                id='password'
                type='password'
                placeholder='••••••••'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <p className='text-destructive rounded-lg bg-red-50 px-3 py-2 text-sm dark:bg-red-950/20'>
                {error}
              </p>
            )}

            <Button
              type='submit'
              className='w-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className='text-muted-foreground text-center text-sm'>
            Don&apos;t have an account?{' '}
            <Link
              href='/auth/sign-up'
              className='text-primary font-medium underline-offset-4 hover:underline'
            >
              Start free with Google →
            </Link>
          </p>

          <p className='text-muted-foreground px-4 text-center text-xs'>
            By signing in you agree to our{' '}
            <Link href='/terms-of-service' className='underline underline-offset-4'>
              Terms
            </Link>{' '}
            and{' '}
            <Link href='/privacy-policy' className='underline underline-offset-4'>
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
