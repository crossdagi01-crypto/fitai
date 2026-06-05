'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { IconQrcode, IconDownload, IconLoader2, IconShare } from '@tabler/icons-react';

interface PartnerQrCodeProps {
  referralCode: string;
}

export function PartnerQrCode({ referralCode }: PartnerQrCodeProps) {
  const [destination, setDestination] = useState<'home' | 'onboarding' | 'pricing'>('home');
  const [isDownloading, setIsDownloading] = useState(false);

  const getDestinationUrl = () => {
    const base =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL || 'https://fitness.gnexuset.com';
    const params = `?ref=${referralCode}`;
    switch (destination) {
      case 'onboarding':
        return `${base}/onboarding${params}`;
      case 'pricing':
        return `${base}/pricing${params}`;
      case 'home':
      default:
        return `${base}/ref/${referralCode}`;
    }
  };

  const shareUrl = getDestinationUrl();
  // Using qrserver API to generate a high quality QR Code
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(
    shareUrl
  )}&color=0A0A0F&bgcolor=FFFFFF&qzone=2&format=png`;

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(qrCodeUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fitlife-partner-qr-${referralCode}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success('QR Code downloaded successfully!');
    } catch (error) {
      console.error('Failed to download QR code', error);
      toast.error('Failed to download QR Code. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join FitLife AI',
          text: `Sign up using my link for custom AI workout & meal planning!`,
          url: shareUrl
        });
        toast.success('Shared successfully!');
      } catch (error) {
        console.error('Sharing failed', error);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard!');
      } catch (err) {
        toast.error('Could not copy link');
      }
    }
  };

  return (
    <Card className='bg-card/30 backdrop-blur-md border border-border/60 shadow-xl overflow-hidden flex flex-col justify-between'>
      <CardHeader className='pb-3 border-b border-border/40'>
        <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
          <IconQrcode className='w-4 h-4 text-[#4F8EF7]' /> Branded QR Code
        </CardTitle>
      </CardHeader>
      <CardContent className='p-5 flex flex-col items-center justify-center gap-4 flex-1'>
        <div className='relative p-3 bg-white rounded-2xl shadow-inner border border-white/20'>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrCodeUrl}
            alt='Partner Referral QR Code'
            className='w-40 h-40 object-contain rounded-lg'
            loading='lazy'
          />
          <div className='absolute inset-0 flex items-center justify-center pointer-events-none'>
            <div className='w-8 h-8 bg-white border-2 border-slate-900 rounded-full flex items-center justify-center shadow-md'>
              <span className='text-[10px] font-black text-slate-900'>FL</span>
            </div>
          </div>
        </div>

        <div className='w-full space-y-3'>
          <div className='flex flex-col gap-1.5'>
            <span className='text-xs font-bold text-muted-foreground uppercase tracking-wider text-center'>
              Destination Page
            </span>
            <div className='grid grid-cols-3 gap-1 bg-muted/40 p-1 rounded-xl border border-border/40'>
              {(['home', 'onboarding', 'pricing'] as const).map((dest) => (
                <button
                  key={dest}
                  onClick={() => setDestination(dest)}
                  className={`text-[10px] font-bold py-1.5 px-2 rounded-lg transition-all capitalize ${
                    destination === dest
                      ? 'bg-[#4F8EF7] text-white shadow-sm'
                      : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                  }`}
                >
                  {dest}
                </button>
              ))}
            </div>
          </div>

          <div className='flex gap-2'>
            <Button
              onClick={handleDownload}
              disabled={isDownloading}
              className='flex-1 rounded-xl bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] hover:opacity-90 text-white font-bold gap-1 text-xs py-2'
            >
              {isDownloading ? (
                <IconLoader2 className='w-3.5 h-3.5 animate-spin' />
              ) : (
                <IconDownload className='w-3.5 h-3.5' />
              )}
              Download PNG
            </Button>
            <Button
              onClick={handleShare}
              variant='outline'
              className='rounded-xl border-border/80 hover:bg-muted/40 gap-1 text-xs py-2'
            >
              <IconShare className='w-3.5 h-3.5' />
              Share
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
