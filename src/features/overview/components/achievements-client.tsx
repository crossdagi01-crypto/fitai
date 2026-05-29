'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Trophy, Flame, Zap, Medal, Crown, Star, TrendingUp, Dumbbell, Users } from 'lucide-react';

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: string;
  xpReward: number;
  category: string;
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  level: number;
  totalXp: number;
  streak: number;
  isCurrentUser?: boolean;
}

interface GamificationData {
  totalXp: number;
  level: number;
  currentXp: number;
  nextLevelXp: number;
  streak: number;
  longestStreak: number;
  totalWorkouts: number;
  achievements: Achievement[];
  leaderboard?: LeaderboardEntry[];
}

const RANK_ICONS = [Crown, Medal, Star];
const RANK_COLORS = ['text-amber-500', 'text-slate-400', 'text-amber-700'];

const CATEGORY_COLORS: Record<string, string> = {
  workout: 'bg-blue-500/10 text-blue-600 border-blue-200',
  nutrition: 'bg-green-500/10 text-green-600 border-green-200',
  streak: 'bg-orange-500/10 text-orange-600 border-orange-200',
  milestone: 'bg-purple-500/10 text-purple-600 border-purple-200',
  social: 'bg-pink-500/10 text-pink-600 border-pink-200'
};

export function AchievementsClient() {
  const [data, setData] = useState<GamificationData | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/gamification').then((r) => r.json()),
      fetch('/api/gamification?type=leaderboard').then((r) => r.json())
    ])
      .then(([gamData, lbData]) => {
        setData(gamData);
        setLeaderboard(lbData.leaderboard ?? lbData ?? []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className='space-y-6'>
        <div className='h-32 animate-pulse bg-muted rounded-xl' />
        <div className='grid grid-cols-2 md:grid-cols-4 gap-4'>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className='h-24 animate-pulse bg-muted rounded-xl' />
          ))}
        </div>
        <div className='h-64 animate-pulse bg-muted rounded-xl' />
      </div>
    );
  }

  if (!data) return null;

  const progressPct = Math.round((data.currentXp / data.nextLevelXp) * 100);

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div>
        <h1 className='text-2xl font-bold'>Achievements</h1>
        <p className='text-sm text-muted-foreground mt-1'>Your fitness journey milestones</p>
      </div>

      {/* XP Level Hero */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <Card className='bg-gradient-to-br from-[#4F8EF7]/10 via-[#7B5EA7]/10 to-transparent border-[#7B5EA7]/20 overflow-hidden relative'>
          <div className='absolute inset-0 bg-gradient-to-br from-[#4F8EF7]/5 to-[#7B5EA7]/5 pointer-events-none' />
          <CardContent className='p-6'>
            <div className='flex items-center gap-6'>
              {/* Level circle */}
              <div className='relative flex-shrink-0'>
                <div className='w-20 h-20 rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] flex items-center justify-center shadow-xl shadow-[#7B5EA7]/30'>
                  <span className='text-white font-black text-3xl'>{data.level}</span>
                </div>
                <div className='absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-500 flex items-center justify-center shadow'>
                  <Trophy size={14} className='text-white' />
                </div>
              </div>

              {/* XP info */}
              <div className='flex-1 min-w-0'>
                <div className='flex items-center gap-2 mb-1'>
                  <h2 className='text-xl font-bold'>Level {data.level}</h2>
                  <Badge className='bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white border-0 gap-1'>
                    <Zap size={10} />
                    {data.totalXp.toLocaleString()} XP
                  </Badge>
                </div>
                <p className='text-sm text-muted-foreground mb-3'>
                  {data.currentXp} / {data.nextLevelXp} XP to Level {data.level + 1}
                </p>
                <div className='relative h-3 rounded-full bg-muted overflow-hidden'>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPct}%` }}
                    transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
                    className='h-full rounded-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]'
                  />
                </div>
                <p className='text-xs text-muted-foreground mt-1'>{progressPct}% to next level</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className='grid grid-cols-2 md:grid-cols-4 gap-3'
      >
        {[
          {
            label: 'Day Streak',
            value: data.streak,
            icon: Flame,
            color: 'text-orange-500',
            bg: 'bg-orange-500/10'
          },
          {
            label: 'Best Streak',
            value: data.longestStreak,
            icon: TrendingUp,
            color: 'text-blue-500',
            bg: 'bg-blue-500/10'
          },
          {
            label: 'Workouts',
            value: data.totalWorkouts,
            icon: Dumbbell,
            color: 'text-purple-500',
            bg: 'bg-purple-500/10'
          },
          {
            label: 'Badges',
            value: data.achievements.length,
            icon: Medal,
            color: 'text-amber-500',
            bg: 'bg-amber-500/10'
          }
        ].map(({ label, value, icon: Icon, color, bg }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 + i * 0.05 }}
          >
            <Card>
              <CardContent className='p-4 text-center'>
                <div
                  className={`w-10 h-10 rounded-full ${bg} flex items-center justify-center mx-auto mb-2`}
                >
                  <Icon size={18} className={color} />
                </div>
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
                <div className='text-xs text-muted-foreground'>{label}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <div className='grid gap-6 lg:grid-cols-2'>
        {/* Achievement Badges */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <Medal size={16} className='text-amber-500' />
                Achievement Badges
                <Badge variant='secondary' className='ml-auto'>
                  {data.achievements.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.achievements.length === 0 ? (
                <div className='text-center py-8 text-muted-foreground'>
                  <Trophy size={32} className='mx-auto mb-2 opacity-30' />
                  <p className='text-sm'>No achievements yet. Keep training!</p>
                </div>
              ) : (
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-3'>
                  {data.achievements.map((achievement, i) => (
                    <motion.div
                      key={achievement.id}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.04 }}
                      className='rounded-xl border p-3 text-center hover:bg-muted/30 transition-colors cursor-default'
                    >
                      <div className='text-3xl mb-1.5'>{achievement.icon}</div>
                      <p className='font-medium text-xs leading-tight'>{achievement.name}</p>
                      {achievement.description && (
                        <p className='text-xs text-muted-foreground mt-0.5 leading-tight line-clamp-2'>
                          {achievement.description}
                        </p>
                      )}
                      <div className='flex items-center justify-center gap-1 mt-2'>
                        <Badge
                          variant='outline'
                          className={`text-xs h-4 ${CATEGORY_COLORS[achievement.category] ?? 'bg-muted'}`}
                        >
                          +{achievement.xpReward} XP
                        </Badge>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card>
            <CardHeader className='pb-3'>
              <CardTitle className='text-base flex items-center gap-2'>
                <Users size={16} className='text-[#4F8EF7]' />
                Leaderboard
              </CardTitle>
            </CardHeader>
            <CardContent>
              {leaderboard.length === 0 ? (
                <div className='text-center py-8 text-muted-foreground'>
                  <Users size={32} className='mx-auto mb-2 opacity-30' />
                  <p className='text-sm'>No leaderboard data yet</p>
                </div>
              ) : (
                <div className='space-y-2'>
                  {leaderboard.slice(0, 10).map((entry, i) => {
                    const RankIcon = RANK_ICONS[i] ?? null;
                    const rankColor = RANK_COLORS[i] ?? 'text-muted-foreground';
                    return (
                      <motion.div
                        key={entry.rank}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.25 + i * 0.04 }}
                        className={`flex items-center gap-3 rounded-lg p-3 transition-colors ${
                          entry.isCurrentUser
                            ? 'bg-gradient-to-r from-[#4F8EF7]/10 to-[#7B5EA7]/10 border border-[#7B5EA7]/20'
                            : 'hover:bg-muted/30'
                        }`}
                      >
                        {/* Rank */}
                        <div className='w-7 text-center flex-shrink-0'>
                          {RankIcon ? (
                            <RankIcon size={18} className={rankColor} />
                          ) : (
                            <span className='text-sm font-bold text-muted-foreground'>
                              {entry.rank}
                            </span>
                          )}
                        </div>

                        {/* Avatar placeholder */}
                        <div className='w-8 h-8 rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] flex items-center justify-center flex-shrink-0'>
                          <span className='text-white text-xs font-bold'>
                            {entry.name.charAt(0).toUpperCase()}
                          </span>
                        </div>

                        {/* Name & level */}
                        <div className='flex-1 min-w-0'>
                          <div className='flex items-center gap-1.5'>
                            <span className='font-medium text-sm truncate'>{entry.name}</span>
                            {entry.isCurrentUser && (
                              <Badge variant='secondary' className='text-xs h-4'>
                                You
                              </Badge>
                            )}
                          </div>
                          <div className='flex items-center gap-2 text-xs text-muted-foreground'>
                            <span>Lv.{entry.level}</span>
                            {entry.streak > 0 && (
                              <span className='flex items-center gap-0.5'>
                                <Flame size={10} className='text-orange-500' />
                                {entry.streak}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* XP */}
                        <div className='text-right flex-shrink-0'>
                          <div className='font-bold text-sm text-[#4F8EF7]'>
                            {entry.totalXp.toLocaleString()}
                          </div>
                          <div className='text-xs text-muted-foreground'>XP</div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
