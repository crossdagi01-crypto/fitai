'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { Smile, Zap, Moon, Activity, Droplet, CheckCircle, ClipboardList } from 'lucide-react';

const METRICS = [
  { key: 'mood', label: 'Mood', Icon: Smile, color: 'text-amber-400 bg-amber-400/10' },
  { key: 'energyLevel', label: 'Energy', Icon: Zap, color: 'text-cyan-400 bg-cyan-400/10' },
  { key: 'sleepQuality', label: 'Sleep', Icon: Moon, color: 'text-purple-400 bg-purple-400/10' },
  { key: 'stressLevel', label: 'Stress', Icon: Activity, color: 'text-rose-400 bg-rose-400/10' }
] as const;

export function HabitsCheckinCard() {
  const [values, setValues] = useState({
    mood: 7,
    energyLevel: 7,
    sleepQuality: 7,
    stressLevel: 4
  });
  const [hydration, setHydration] = useState(6);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await fetch('/api/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, hydrationCups: hydration })
      });
      if (res.ok) {
        setDone(true);
        toast.success('Daily check-in saved! +10 XP');
      } else {
        toast.error('Failed to save check-in');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className='rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent backdrop-blur-sm p-6 text-center shadow-[0_8px_32px_rgba(16,185,129,0.08)]'>
        <div className='w-12 h-12 rounded-full bg-emerald-500/25 flex items-center justify-center mx-auto mb-4 border border-emerald-500/30'>
          <CheckCircle className='text-emerald-400 w-6 h-6' />
        </div>
        <h4 className='font-extrabold text-foreground text-sm'>Daily Check-in Complete</h4>
        <p className='text-xs text-muted-foreground mt-1'>Successfully claimed +10 XP reward</p>
      </div>
    );
  }

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden flex flex-col justify-between'>
      {/* Header */}
      <div className='px-5 pt-5 pb-3 flex items-center gap-2 border-b border-border/10'>
        <div className='p-1.5 rounded-lg bg-primary/5 text-primary border border-primary/10'>
          <ClipboardList size={13} />
        </div>
        <h3 className='text-sm font-bold text-foreground'>Daily Check-in</h3>
      </div>

      {/* Content */}
      <div className='p-5 space-y-4'>
        {METRICS.map(({ key, label, Icon, color }) => (
          <div key={key} className='space-y-1.5'>
            <div className='flex justify-between items-center text-xs'>
              <div className='flex items-center gap-2'>
                <div className={`p-1 rounded-md ${color}`}>
                  <Icon size={12} className='stroke-[2.5]' />
                </div>
                <span className='font-medium text-muted-foreground/90'>{label}</span>
              </div>
              <span className='font-bold text-foreground tabular-nums'>{values[key]}/10</span>
            </div>
            <Slider
              min={1}
              max={10}
              step={1}
              value={[values[key]]}
              onValueChange={([v]) => setValues((prev) => ({ ...prev, [key]: v }))}
              className='py-1 cursor-pointer'
            />
          </div>
        ))}

        {/* Hydration */}
        <div className='space-y-1.5 border-t border-border/10 pt-3'>
          <div className='flex justify-between items-center text-xs'>
            <div className='flex items-center gap-2'>
              <div className='p-1 rounded-md text-cyan-400 bg-cyan-400/10'>
                <Droplet size={12} className='stroke-[2.5]' />
              </div>
              <span className='font-medium text-muted-foreground/90'>Hydration</span>
            </div>
            <span className='font-bold text-foreground tabular-nums'>{hydration} cups</span>
          </div>
          <Slider
            min={0}
            max={15}
            step={1}
            value={[hydration]}
            onValueChange={([v]) => setHydration(v)}
            className='py-1 cursor-pointer'
          />
        </div>

        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className='w-full text-xs font-bold py-4 rounded-xl transition-all duration-300 bg-gradient-to-r from-primary to-purple-600 hover:opacity-95 shadow-md shadow-primary/10 hover:shadow-primary/20 text-white mt-2 h-9'
        >
          {submitting ? 'Saving...' : 'Submit Check-in'}
        </Button>
      </div>
    </div>
  );
}
