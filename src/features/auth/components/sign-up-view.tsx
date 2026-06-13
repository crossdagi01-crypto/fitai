'use client';

import { CustomIcons } from '@/components/custom-icons';
import { cn } from '@/lib/utils';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Smartphone, Download, Loader2 } from 'lucide-react';
import { InteractiveGridPattern } from './interactive-grid';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export default function SignUpViewPage() {
  const [loading, setLoading] = useState(false);

  // PWA Prompt inside sign-up view
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [userAgentInfo, setUserAgentInfo] = useState({
    isiOS: false,
    isSafari: false,
    isMac: false
  });

  useEffect(() => {
    setIsStandalone(window.matchMedia('(display-mode: standalone)').matches);

    const ua = navigator.userAgent;
    const isiOS =
      /iPad|iPhone|iPod/.test(ua) && !(window as unknown as Record<string, unknown>).MSStream;
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    setUserAgentInfo({ isiOS, isSafari, isMac });

    const handleBeforePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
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

  const handleGoogle = () => {
    setLoading(true);
    signIn('google', { callbackUrl: '/onboarding' });
  };

  return (
    <div className='relative flex min-h-screen flex-col items-center justify-center overflow-hidden md:grid lg:max-w-none lg:grid-cols-2 lg:px-0 bg-[#0A0A0F]'>
      {/* Left panel */}
      <div className='relative hidden h-full flex-col p-10 lg:flex dark:border-r border-white/10'>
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
      <div className='relative flex h-full items-center justify-center p-4 lg:p-8 overflow-hidden bg-[#0A0A0F]'>
        {/* Decorative background gradients */}
        <div className='absolute -top-[30%] -left-[30%] w-[70%] h-[70%] rounded-full bg-[radial-gradient(circle,rgba(123,94,167,0.12)_0%,transparent_70%)] blur-3xl pointer-events-none' />
        <div className='absolute -bottom-[30%] -right-[30%] w-[70%] h-[70%] rounded-full bg-[radial-gradient(circle,rgba(79,142,247,0.12)_0%,transparent_70%)] blur-3xl pointer-events-none' />

        <InteractiveGridPattern
          className={cn(
            'mask-[radial-gradient(500px_circle_at_center,white,transparent)]',
            'opacity-10 stroke-white/20'
          )}
        />

        <div className='relative z-10 flex w-full max-w-sm flex-col items-center justify-center space-y-6'>
          {/* Mobile logo */}
          <div className='flex items-center gap-2 lg:hidden'>
            <CustomIcons.Strength size={24} className='text-[#7B5EA7]' />
            <span className='text-xl font-bold text-white'>FitLife AI</span>
          </div>

          {/* Premium Glassmorphic Card Container */}
          <div className='relative group/card w-full rounded-3xl p-[1px] bg-gradient-to-b from-white/15 to-white/5 shadow-2xl transition-all duration-300 hover:from-white/20 hover:to-white/10'>
            {/* Outer animated soft glow */}
            <div className='absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#7B5EA7] to-[#4F8EF7] opacity-20 blur-xl transition-all duration-1000 group-hover/card:opacity-35' />

            <div className='relative flex flex-col items-center justify-center p-8 rounded-[23px] bg-[#0E0E16]/90 backdrop-blur-2xl space-y-6'>
              {/* Header */}
              <div className='text-center space-y-2'>
                <h1 className='text-2xl font-black tracking-tight text-white'>
                  Start transformation
                </h1>
                <p className='text-muted-foreground text-xs font-medium max-w-[240px] mx-auto leading-relaxed'>
                  Free forever. No credit card required.
                </p>
              </div>

              {/* Inline PWA Install Callout */}
              {!isStandalone && deferredPrompt && (
                <button
                  type='button'
                  onClick={handlePWAInstall}
                  className='w-full flex items-center justify-between gap-3 text-xs bg-gradient-to-r from-[#7B5EA7]/10 to-[#4F8EF7]/10 hover:from-[#7B5EA7]/15 hover:to-[#4F8EF7]/15 border border-white/10 hover:border-white/20 rounded-2xl p-3 text-left transition-all duration-300 group shadow-md'
                >
                  <div className='flex gap-2.5 items-center'>
                    <div className='p-2 bg-white/5 rounded-xl border border-white/10 text-[#7B5EA7] group-hover:scale-105 transition-transform duration-300'>
                      <Smartphone size={14} className='stroke-[2.5]' />
                    </div>
                    <div>
                      <h4 className='font-black text-white uppercase tracking-tight text-[9px]'>
                        Install App
                      </h4>
                      <p className='text-[8px] text-muted-foreground font-semibold leading-relaxed'>
                        Homescreen launch & offline access
                      </p>
                    </div>
                  </div>
                  <Download
                    size={12}
                    className='text-[#7B5EA7] group-hover:translate-y-0.5 transition-transform duration-300'
                  />
                </button>
              )}

              {/* Super premium, custom Google OAuth button with glow & hover animations */}
              <button
                onClick={handleGoogle}
                type='button'
                disabled={loading}
                className='group relative w-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm font-bold text-white transition-all duration-300 hover:bg-white/[0.08] hover:border-white/20 active:scale-[0.98] shadow-lg hover:shadow-[0_0_20px_rgba(123,94,167,0.2)] flex items-center justify-center gap-3 disabled:opacity-50 disabled:pointer-events-none'
              >
                {/* Dynamic light shimmer */}
                <div className='absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/5 to-transparent transition-transform duration-1000 group-hover:translate-x-full' />

                {loading ? (
                  <Loader2 className='h-5 w-5 animate-spin text-[#7B5EA7]' />
                ) : (
                  <svg
                    className='h-5 w-5 transition-transform duration-300 group-hover:scale-110'
                    viewBox='0 0 24 24'
                  >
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
                )}

                <span className='relative z-10 tracking-wide'>
                  {loading ? 'Connecting...' : 'Continue with Google'}
                </span>
              </button>

              <div className='text-center pt-2'>
                <span className='text-muted-foreground text-[11px] font-semibold'>
                  Already have an account?{' '}
                  <Link
                    href='/auth/sign-in'
                    className='text-[#7B5EA7] hover:text-[#4F8EF7] underline underline-offset-4 font-bold transition-colors duration-300'
                  >
                    Sign in
                  </Link>
                </span>
              </div>
            </div>
          </div>

          <p className='text-muted-foreground px-4 text-center text-[10px] leading-relaxed max-w-[280px]'>
            By signing up you agree to our{' '}
            <Link
              href='/terms-of-service'
              className='underline underline-offset-4 text-white/60 hover:text-white transition-colors duration-300'
            >
              Terms
            </Link>{' '}
            and{' '}
            <Link
              href='/privacy-policy'
              className='underline underline-offset-4 text-white/60 hover:text-white transition-colors duration-300'
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
