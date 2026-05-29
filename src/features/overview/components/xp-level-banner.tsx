'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Flame, Trophy, Zap } from 'lucide-react';

interface GamificationData {
  totalXp: number;
  level: number;
  currentXp: number;
  nextLevelXp: number;
  streak: number;
  longestStreak: number;
  totalWorkouts: number;
  achievements: { id: string; name: string; icon: string }[];
}

export function XpLevelBanner() {
  const [data, setData] = useState<GamificationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/gamification')
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className='h-16 animate-pulse rounded-xl bg-muted' />;
  }

  if (!data) return null;

  const progressPct = Math.round((data.currentXp / data.nextLevelXp) * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className='rounded-xl bg-gradient-to-r from-[#4F8EF7]/10 via-[#7B5EA7]/10 to-[#4F8EF7]/5 border border-[#7B5EA7]/20 p-4'
    >
      <div className='flex items-center gap-4'>
        {/* Level badge */}
        <div className='flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] flex items-center justify-center shadow-lg shadow-[#7B5EA7]/20'>
          <span className='text-white font-bold text-lg'>{data.level}</span>
        </div>

        {/* XP progress */}
        <div className='flex-1 min-w-0'>
          <div className='flex items-center justify-between mb-1'>
            <div className='flex items-center gap-2'>
              <span className='font-semibold text-sm'>Level {data.level}</span>
              <Badge variant='secondary' className='text-xs gap-1 h-5'>
                <Zap size={10} />
                {data.totalXp.toLocaleString()} XP
              </Badge>
            </div>
            <span className='text-xs text-muted-foreground'>
              {data.currentXp}/{data.nextLevelXp} to next
            </span>
          </div>
          <Progress value={progressPct} className='h-2' />
        </div>

        {/* Streak */}
        <div className='flex-shrink-0 flex items-center gap-1.5 rounded-lg bg-orange-500/10 px-3 py-2'>
          <Flame size={16} className='text-orange-500' />
          <div className='text-center'>
            <div className='font-bold text-sm text-orange-500'>{data.streak}</div>
            <div className='text-xs text-muted-foreground leading-none'>streak</div>
          </div>
        </div>

        {/* Achievements count */}
        <div className='flex-shrink-0 hidden sm:flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-3 py-2'>
          <Trophy size={16} className='text-amber-500' />
          <div className='text-center'>
            <div className='font-bold text-sm text-amber-500'>{data.achievements.length}</div>
            <div className='text-xs text-muted-foreground leading-none'>badges</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
