'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Icons } from '@/components/icons';
import { Card } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';

interface AdCampaign {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetUrl: string;
}

export function UserDashboardAd() {
  const [ad, setAd] = useState<AdCampaign | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasTrackedView, setHasTrackedView] = useState(false);

  useEffect(() => {
    async function fetchAd() {
      try {
        const res = await fetch('/api/ads');
        if (res.ok) {
          const ads: AdCampaign[] = await res.json();
          if (ads.length > 0) {
            // Pick a random ad from the targeted list
            const selectedAd = ads[Math.floor(Math.random() * ads.length)];
            setAd(selectedAd);
          }
        }
      } catch (err) {
        console.error('[FETCH_ADS_UI_ERROR]', err);
      } finally {
        setIsLoading(false);
      }
    }

    fetchAd();
  }, []);

  // Track view when the ad is loaded
  useEffect(() => {
    if (ad && !hasTrackedView) {
      setHasTrackedView(true);
      fetch(`/api/ads/${ad.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'view' })
      }).catch((err) => console.error('[TRACK_VIEW_ERROR]', err));
    }
  }, [ad, hasTrackedView]);

  const handleClick = async () => {
    if (!ad) return;
    // Fire click tracking beacon (non-blocking)
    fetch(`/api/ads/${ad.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'click' })
    }).catch((err) => console.error('[TRACK_CLICK_ERROR]', err));

    // Redirect to the target URL
    window.open(ad.targetUrl, '_blank', 'noopener,noreferrer');
  };

  if (isLoading || !ad) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className='w-full mb-6'
      >
        <Card
          onClick={handleClick}
          className='relative overflow-hidden cursor-pointer group border border-amber-500/20 bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950/40 p-5 md:p-6 shadow-2xl hover:border-amber-500/40 hover:shadow-amber-950/20 transition-all duration-300 rounded-2xl'
        >
          {/* Decorative neon gradient glow in background */}
          <div className='absolute top-0 right-0 w-80 h-80 bg-radial-gradient from-amber-500/10 to-transparent blur-3xl opacity-60 pointer-events-none -mr-20 -mt-20' />

          <div className='flex flex-col md:flex-row gap-5 items-center relative z-10'>
            {ad.imageUrl ? (
              <div className='relative w-full md:w-32 h-24 rounded-lg overflow-hidden border border-zinc-800 shrink-0'>
                <Image
                  src={ad.imageUrl}
                  alt={ad.title}
                  fill
                  unoptimized
                  className='object-cover group-hover:scale-105 transition-transform duration-500'
                />
              </div>
            ) : (
              <div className='flex items-center justify-center w-full md:w-32 h-24 rounded-lg bg-zinc-900/60 border border-zinc-800 shrink-0'>
                <Icons.logo className='h-8 w-8 text-amber-500/40' />
              </div>
            )}

            <div className='flex-1 text-center md:text-left'>
              <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-2'>
                <span className='w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse' />
                Featured Offer
              </span>
              <h3 className='text-lg font-bold text-zinc-100 group-hover:text-amber-400 transition-colors duration-200'>
                {ad.title}
              </h3>
              {ad.description && (
                <p className='text-sm text-zinc-400 mt-1 max-w-2xl line-clamp-2 leading-relaxed'>
                  {ad.description}
                </p>
              )}
            </div>

            <div className='shrink-0 flex items-center justify-center'>
              <div className='flex items-center justify-center w-11 h-11 rounded-full bg-zinc-900/80 border border-zinc-800 text-amber-500 group-hover:bg-amber-500 group-hover:text-zinc-950 transition-all duration-300 shadow-md'>
                <Icons.arrowRight className='h-5 w-5 group-hover:translate-x-0.5 transition-transform' />
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
