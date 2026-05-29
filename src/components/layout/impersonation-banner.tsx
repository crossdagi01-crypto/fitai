'use client';

import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { useState } from 'react';
import { toast } from 'sonner';

interface ImpersonationBannerProps {
  userEmail: string;
}

export function ImpersonationBanner({ userEmail }: ImpersonationBannerProps) {
  const [exiting, setExiting] = useState(false);

  const handleExit = async () => {
    setExiting(true);
    try {
      const res = await fetch('/api/admin/impersonate/exit', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to exit impersonation');
      toast.success('Impersonation ended — returning to admin panel');
      setTimeout(() => {
        window.location.href = '/dashboard/admin/clients';
      }, 1000);
    } catch (err) {
      toast.error('Error ending session');
      setExiting(false);
    }
  };

  return (
    <div className='w-full bg-[#111118]/90 backdrop-blur-md border-b border-amber-500/30 text-amber-200 px-4 py-2.5 flex items-center justify-between gap-4 text-sm z-50 animate-fade-in shadow-[0_4px_20px_rgba(245,158,11,0.1)]'>
      <div className='flex items-center gap-2'>
        <div className='flex h-6 w-6 items-center justify-center rounded-full bg-amber-500/20 text-amber-400'>
          <CustomIcons.Status.Active size={12} className='animate-pulse' />
        </div>
        <span>
          Impersonating Client: <strong className='text-white font-semibold'>{userEmail}</strong>
        </span>
      </div>
      <Button
        variant='outline'
        size='sm'
        disabled={exiting}
        onClick={handleExit}
        className='h-8 border-amber-500/40 text-amber-200 hover:bg-amber-500 hover:text-black rounded-lg transition-all duration-300 text-xs px-3 font-medium bg-transparent'
      >
        {exiting ? 'Exiting...' : 'Exit Session'}
      </Button>
    </div>
  );
}
