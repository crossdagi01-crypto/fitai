'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, X, Download, Monitor, Info, Share2, Compass, PlusSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: Array<string>;
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function PWAHeaderButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [userAgentInfo, setUserAgentInfo] = useState({
    isiOS: false,
    isSafari: false,
    isMac: false
  });

  useEffect(() => {
    // Check if running in standalone display mode
    const standaloneCheck = window.matchMedia('(display-mode: standalone)').matches;
    setIsStandalone(standaloneCheck);

    // Get client browser specifications
    const ua = navigator.userAgent;
    const isiOS = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    setUserAgentInfo({ isiOS, isSafari, isMac });

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      // Use native browser installer if available (Chrome/Edge/etc.)
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`PWA native install outcome: ${outcome}`);
      setDeferredPrompt(null);
    } else {
      // Show custom overlay instructions for unsupported automatic install (iOS, Safari macOS, etc.)
      setShowInstructions(true);
    }
  };

  // Hide button completely if already launched in standalone mode
  if (isStandalone) {
    return null;
  }

  return (
    <>
      <Button
        onClick={handleInstallClick}
        variant='outline'
        size='sm'
        className='h-9 px-3.5 bg-gradient-to-r from-primary/15 to-purple-500/10 border border-primary/30 hover:border-primary/50 text-white text-xs font-black uppercase rounded-xl transition-all shadow-sm flex items-center gap-1.5 shrink-0'
      >
        <Download size={14} className='text-primary stroke-[2.5]' />
        <span className='hidden sm:inline'>Install App</span>
        <span className='sm:hidden'>Install</span>
      </Button>

      {/* 🔮 BEAUTIFUL MANUAL PWA INSTALLATION DIALOG */}
      <AnimatePresence>
        {showInstructions && (
          <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07070E]/85 backdrop-blur-md'>
            {/* Click outside to close */}
            <div className='absolute inset-0' onClick={() => setShowInstructions(false)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className='relative w-full max-w-md rounded-3xl border border-white/10 bg-zinc-950/95 p-6 shadow-2xl overflow-hidden text-white flex flex-col gap-5 text-left z-10'
            >
              {/* Decorative Blur Gradients */}
              <div className='absolute -top-20 -left-20 w-40 h-40 bg-primary/15 rounded-full blur-3xl pointer-events-none' />
              <div className='absolute -bottom-20 -right-20 w-40 h-40 bg-purple-500/15 rounded-full blur-3xl pointer-events-none' />

              {/* Header */}
              <div className='flex justify-between items-center pb-2 border-b border-white/5'>
                <div className='flex items-center gap-2.5'>
                  <div className='p-2 bg-primary/10 rounded-xl border border-primary/20 text-primary'>
                    <Monitor size={18} className='stroke-[2.5]' />
                  </div>
                  <div>
                    <h3 className='text-sm font-black uppercase tracking-tight text-white'>
                      How to Install FitLife AI
                    </h3>
                    <p className='text-[9px] text-muted-foreground font-black uppercase tracking-wider'>
                      Device & Browser Guide
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowInstructions(false)}
                  className='p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white transition-all border border-white/5'
                >
                  <X size={14} />
                </button>
              </div>

              {/* Instruction panels based on platform */}
              <div className='space-y-4 text-xs font-semibold text-zinc-300 leading-relaxed'>
                {userAgentInfo.isiOS ? (
                  /* iOS / iPhone / iPad Safari */
                  <div className='space-y-3'>
                    <div className='bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl flex items-start gap-3'>
                      <Share2 className='text-[#4F8EF7] shrink-0 mt-0.5' size={16} />
                      <p>
                        1. Tap the{' '}
                        <span className='text-white font-extrabold uppercase'>Share button</span> in
                        Safari (bottom navigation bar).
                      </p>
                    </div>
                    <div className='bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl flex items-start gap-3'>
                      <PlusSquare className='text-purple-400 shrink-0 mt-0.5' size={16} />
                      <p>
                        2. Scroll down and tap{' '}
                        <span className='text-white font-extrabold uppercase'>
                          "Add to Home Screen"
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                ) : userAgentInfo.isMac && userAgentInfo.isSafari ? (
                  /* macOS Safari */
                  <div className='space-y-3'>
                    <div className='bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl flex items-start gap-3'>
                      <Share2 className='text-[#4F8EF7] shrink-0 mt-0.5' size={16} />
                      <p>
                        1. Click the{' '}
                        <span className='text-white font-extrabold uppercase'>Share icon</span> in
                        Safari's top right toolbar.
                      </p>
                    </div>
                    <div className='bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl flex items-start gap-3'>
                      <PlusSquare className='text-purple-400 shrink-0 mt-0.5' size={16} />
                      <p>
                        2. Select{' '}
                        <span className='text-white font-extrabold uppercase'>"Add to Dock"</span>{' '}
                        to create a dedicated app shortcut on your Mac.
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Desktop / PC Chrome, Edge, Firefox, or other systems */
                  <div className='space-y-3'>
                    <div className='bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl flex items-start gap-3'>
                      <Download className='text-[#4F8EF7] shrink-0 mt-0.5' size={16} />
                      <p>
                        1. Look at your browser's{' '}
                        <span className='text-white font-extrabold uppercase'>address bar</span>{' '}
                        (top right). You will see an Install icon (overlapping squares with
                        down-arrow or three dots).
                      </p>
                    </div>
                    <div className='bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl flex items-start gap-3'>
                      <Compass className='text-purple-400 shrink-0 mt-0.5' size={16} />
                      <p>
                        2. Alternatively, open your browser options (three vertical dots) and click{' '}
                        <span className='text-white font-extrabold'>"Save and share"</span> ➔{' '}
                        <span className='text-white font-extrabold'>"Install FitLife AI"</span>.
                      </p>
                    </div>
                  </div>
                )}

                <div className='rounded-2xl bg-primary/10 border border-primary/15 p-4 flex items-start gap-3 text-[11px] text-primary leading-relaxed mt-2 font-bold'>
                  <Info size={16} className='shrink-0 mt-0.5 text-primary' />
                  <p>
                    Once installed, FitLife AI will operate like a native application with dedicated
                    dock shortcuts, standalone window displays, and fully enabled offline biometric
                    tracking!
                  </p>
                </div>
              </div>

              {/* Close CTA */}
              <Button
                onClick={() => setShowInstructions(false)}
                className='w-full h-11 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-black uppercase text-xs rounded-xl tracking-wider mt-2 transition-all'
              >
                Close Instructions
              </Button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
