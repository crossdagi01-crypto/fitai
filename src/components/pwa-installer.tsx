'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, X, Download, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: Array<string>;
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function PWAInstaller() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // 1. Service Worker handling
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        // Production: register the network-first service worker.
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('/sw.js').then(
            (registration) => {
              console.log('ServiceWorker registration successful with scope: ', registration.scope);
            },
            (err) => {
              console.error('ServiceWorker registration failed: ', err);
            }
          );
        });
      } else {
        // Development: a previously-registered SW caches stale HTML that points
        // at deleted /_next chunks, breaking hydration (frozen page, no
        // animations). Actively unregister it and purge caches so dev is clean.
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          registrations.forEach((registration) => registration.unregister());
        });
        if (typeof caches !== 'undefined') {
          caches.keys().then((keys) => keys.forEach((key) => caches.delete(key)));
        }
      }
    }

    // 2. Detect PWA installation state
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) {
      return; // Already installed, do not show install widget
    }

    const hasDeclined = localStorage.getItem('pwa_prompt_declined');
    if (hasDeclined) {
      // If declined recently, we check the age of the decline (e.g. 3 days)
      const declinedTime = parseInt(hasDeclined);
      const now = Date.now();
      if (now - declinedTime < 3 * 24 * 60 * 60 * 1000) {
        return; // Decline is still active
      }
    }

    // 3. Listen for PWA installation prompt trigger
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      // Store prompt event for triggering later
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Trigger prompt window
    deferredPrompt.prompt();

    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installation response: ${outcome}`);

    // Clear deferred prompt state
    setDeferredPrompt(null);
    setIsVisible(false);

    if (outcome === 'accepted') {
      localStorage.setItem('pwa_installed', 'true');
    } else {
      localStorage.setItem('pwa_prompt_declined', Date.now().toString());
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem('pwa_prompt_declined', Date.now().toString());
  };

  return (
    <AnimatePresence>
      {isVisible && deferredPrompt && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          transition={{ type: 'spring', damping: 25, stiffness: 220 }}
          className='fixed bottom-6 right-6 z-50 w-full max-w-sm'
        >
          <div className='relative rounded-3xl border border-white/10 bg-zinc-950/85 backdrop-blur-xl p-5 shadow-2xl overflow-hidden text-white flex flex-col gap-4'>
            {/* Absolute Glow */}
            <div className='absolute -top-12 -left-12 w-24 h-24 bg-primary/20 rounded-full blur-2xl pointer-events-none' />
            <div className='absolute -bottom-12 -right-12 w-24 h-24 bg-purple-500/20 rounded-full blur-2xl pointer-events-none' />

            {/* Header section with icon & close */}
            <div className='flex justify-between items-start gap-2'>
              <div className='flex gap-3 items-center'>
                <div className='p-2.5 rounded-2xl bg-primary/10 border border-primary/20 text-primary'>
                  <Smartphone size={20} className='stroke-[2.5]' />
                </div>
                <div>
                  <h4 className='text-sm font-black uppercase tracking-tight text-white flex items-center gap-1.5'>
                    Install FitLife AI
                    <span className='flex gap-0.5'>
                      <Star size={10} className='fill-yellow-500 text-yellow-500' />
                    </span>
                  </h4>
                  <p className='text-[10px] text-muted-foreground font-semibold uppercase tracking-wider'>
                    Fast homescreen access
                  </p>
                </div>
              </div>

              <button
                onClick={handleDismiss}
                className='p-1 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-all border border-white/5'
              >
                <X size={14} />
              </button>
            </div>

            {/* Prompt description */}
            <p className='text-xs text-zinc-300 font-medium leading-relaxed'>
              Experience dynamic progressive overload routines, offline biometric analytics, and
              lightning-fast loads. Add FitLife AI directly to your homescreen!
            </p>

            {/* CTAs */}
            <div className='flex items-center gap-2 mt-1'>
              <Button
                onClick={handleDismiss}
                variant='outline'
                className='flex-1 h-9 bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-300 hover:text-white text-[10px] font-black uppercase rounded-xl transition-all'
              >
                Maybe Later
              </Button>
              <Button
                onClick={handleInstallClick}
                className='flex-1 h-9 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white hover:opacity-90 text-[10px] font-black uppercase rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5'
              >
                <Download size={12} className='stroke-[2.5]' /> Install App
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
