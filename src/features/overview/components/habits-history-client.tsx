'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { History, Droplets, Zap, Moon, Heart, Smile } from 'lucide-react';

interface CheckIn {
  id: string;
  loggedAt: string;
  mood: number;
  energyLevel: number;
  sleepQuality: number;
  stressLevel: number;
  hydrationCups: number;
  xpEarned?: number;
}

const METRIC_CONFIG = [
  { key: 'mood' as const, label: 'Mood', icon: Smile, color: 'text-yellow-500' },
  { key: 'energyLevel' as const, label: 'Energy', icon: Zap, color: 'text-blue-500' },
  { key: 'sleepQuality' as const, label: 'Sleep', icon: Moon, color: 'text-indigo-500' },
  { key: 'stressLevel' as const, label: 'Stress', icon: Heart, color: 'text-red-500' }
];

function ScoreDot({ value, max = 10 }: { value: number; max?: number }) {
  const pct = (value / max) * 100;
  const color = pct >= 70 ? 'bg-green-500' : pct >= 40 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className='flex items-center gap-1.5'>
      <div className={`w-2 h-2 rounded-full ${color}`} />
      <span className='text-sm font-medium'>{value}</span>
    </div>
  );
}

export function HabitsHistoryClient() {
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/habits?days=7')
      .then((r) => r.json())
      .then((data) => setCheckIns(data.checkIns ?? data ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base flex items-center gap-2'>
          <History size={16} className='text-[#4F8EF7]' />
          Recent Check-ins
          <Badge variant='secondary' className='ml-auto text-xs'>
            Last 7 days
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className='space-y-3'>
            {[1, 2, 3].map((i) => (
              <div key={i} className='h-16 animate-pulse bg-muted rounded-lg' />
            ))}
          </div>
        ) : checkIns.length === 0 ? (
          <div className='text-center py-8 text-muted-foreground'>
            <History size={32} className='mx-auto mb-2 opacity-30' />
            <p className='text-sm'>No check-ins yet. Start your first one above!</p>
          </div>
        ) : (
          <div className='space-y-3'>
            {checkIns.map((ci, i) => {
              const date = new Date(ci.loggedAt);
              const isToday = date.toDateString() === new Date().toDateString();
              return (
                <motion.div
                  key={ci.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className='rounded-xl border p-4 hover:bg-muted/30 transition-colors'
                >
                  <div className='flex items-center justify-between mb-3'>
                    <div className='flex items-center gap-2'>
                      <span className='font-medium text-sm'>
                        {isToday
                          ? 'Today'
                          : date.toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric'
                            })}
                      </span>
                      {isToday && (
                        <Badge variant='secondary' className='text-xs h-4'>
                          Today
                        </Badge>
                      )}
                    </div>
                    <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                      <Droplets size={12} className='text-blue-400' />
                      {ci.hydrationCups} cups
                      {ci.xpEarned && (
                        <Badge
                          variant='outline'
                          className='text-xs h-4 ml-1 text-amber-600 border-amber-200'
                        >
                          +{ci.xpEarned} XP
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className='grid grid-cols-4 gap-2'>
                    {METRIC_CONFIG.map(({ key, label, icon: Icon, color }) => (
                      <div key={key} className='text-center'>
                        <Icon size={12} className={`mx-auto mb-1 ${color}`} />
                        <ScoreDot value={ci[key]} />
                        <p className='text-xs text-muted-foreground mt-0.5'>{label}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
