'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Calendar } from 'lucide-react';
import { useTransition } from 'react';

const TIMEFRAMES = [
  { value: '1min', label: 'Last 1 Minute' },
  { value: '15min', label: 'Last 15 Minutes' },
  { value: '30min', label: 'Last 30 Minutes' },
  { value: '45min', label: 'Last 45 Minutes' },
  { value: '1hr', label: 'Last 1 Hour' },
  { value: '24hr', label: 'Last 24 Hours' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: '6m', label: 'Last 6 Months' },
  { value: '1y', label: 'Last 1 Year' },
  { value: 'all', label: 'All Time' }
];

export function DashboardTimeframeSelector() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const currentTimeframe = searchParams.get('timeframe') || '1y';

  function handleTimeframeChange(val: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (val === '1y') {
      params.delete('timeframe'); // keep URL clean by deleting default
    } else {
      params.set('timeframe', val);
    }

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  return (
    <div className='flex items-center gap-2'>
      <div className='flex items-center gap-1.5 rounded-xl border border-border/40 bg-card/60 backdrop-blur-sm px-3 py-1.5 text-xs text-muted-foreground font-semibold'>
        <Calendar size={13} className='text-muted-foreground/75' />
        <span>Timeframe:</span>
      </div>
      <Select value={currentTimeframe} onValueChange={handleTimeframeChange} disabled={isPending}>
        <SelectTrigger className='w-[180px] h-9 rounded-xl border-border/40 bg-card/60 backdrop-blur-sm text-xs font-bold text-foreground focus:ring-primary/20'>
          <SelectValue placeholder='Select timeframe' />
        </SelectTrigger>
        <SelectContent className='bg-card border-border/40 rounded-xl'>
          {TIMEFRAMES.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              className='text-xs font-semibold focus:bg-primary focus:text-primary-foreground rounded-lg cursor-pointer'
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
