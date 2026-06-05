'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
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

  useEffect(() => {
    // Check if running in standalone display mode
    const standaloneCheck = window.matchMedia('(display-mode: standalone)').matches;
    setIsStandalone(standaloneCheck);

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
    }
  };

  // Hide button completely if already launched in standalone mode OR if native prompt is not available
  if (isStandalone || !deferredPrompt) {
    return null;
  }

  return (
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
  );
}
