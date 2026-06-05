'use client';

import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Smartphone, Download } from 'lucide-react';
import { InteractiveGridPattern } from './interactive-grid';
import { cn } from '@/lib/utils';

export default function SignUpViewPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // PWA Prompt inside sign-up view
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

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Call register API
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Registration failed. Please try again.');
        setLoading(false);
        return;
      }

      // Auto sign-in after registration
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false
      });

      if (result?.error) {
        setError('Account created, but automatic sign-in failed. Please sign in manually.');
        setLoading(false);
      } else {
        window.location.href = '/onboarding';
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    signIn('google', { callbackUrl: '/onboarding' });
  };

  return (
    <div className='relative flex min-h-screen flex-col items-center justify-center overflow-hidden md:grid lg:max-w-none lg:grid-cols-2 lg:px-0'>
      {/* Left panel */}
      <div className='relative hidden h-full flex-col p-10 lg:flex dark:border-r'>
        <div className='absolute inset-0 bg-gradient-to-br from-[#7B5EA7] to-[#4F8EF7]' />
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

        <div className='relative z-20 mt-auto space-y-6'>
          <div>
            <h2 className='text-3xl font-bold text-white'>
              Your AI fitness coach
              <br />
              is waiting for you.
            </h2>
            <p className='mt-3 text-white/70'>
              Get a personalized 7-day meal plan and 4-week training program in minutes. Reviewed by
              your dedicated AI coach.
            </p>
          </div>
          {/* Feature pills */}
          <div className='flex flex-wrap gap-2'>
            {[
              {
                icon: <CustomIcons.Nutrition size={14} className='mr-1.5' />,
                text: 'AI Meal Plans'
              },
              {
                icon: <CustomIcons.Strength size={14} className='mr-1.5' />,
                text: 'Custom Workouts'
              },
              { icon: <CustomIcons.Coach size={14} className='mr-1.5' />, text: 'Coach Review' },
              {
                icon: <CustomIcons.Report size={14} className='mr-1.5' />,
                text: 'Progress Tracking'
              },
              {
                icon: <CustomIcons.StreakFlame size={14} className='mr-1.5' />,
                text: 'Streak System'
              }
            ].map((f) => (
              <span
                key={f.text}
                className='flex items-center rounded-full bg-white/20 px-3 py-1 text-sm text-white backdrop-blur-sm'
              >
                {f.icon} {f.text}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className='flex h-full items-center justify-center p-4 lg:p-8'>
        <div className='flex w-full max-w-sm flex-col items-center justify-center space-y-6'>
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
            <h1 className='text-2xl font-bold tracking-tight'>Start your transformation</h1>
            <p className='text-muted-foreground mt-1 text-sm'>
              Free forever. No credit card required.
            </p>
          </div>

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

          <form onSubmit={handleSignUp} className='w-full space-y-4'>
            <div className='space-y-1'>
              <Label htmlFor='name'>Full name</Label>
              <Input
                id='name'
                type='text'
                placeholder='Alex Johnson'
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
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
              <Label htmlFor='password'>Password</Label>
              <Input
                id='password'
                type='password'
                placeholder='Min 8 characters'
                minLength={8}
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
              className='w-full bg-gradient-to-r from-[#7B5EA7] to-[#4F8EF7] text-white'
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create free account →'}
            </Button>
          </form>

          <p className='text-muted-foreground text-center text-sm'>
            Already have an account?{' '}
            <Link
              href='/auth/sign-in'
              className='text-primary font-medium underline-offset-4 hover:underline'
            >
              Sign in
            </Link>
          </p>

          <p className='text-muted-foreground px-4 text-center text-xs'>
            By creating an account you agree to our{' '}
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
