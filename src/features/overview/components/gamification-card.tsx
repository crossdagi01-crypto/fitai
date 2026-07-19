'use client';

import { useEffect, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  Shield,
  Sparkles,
  Award,
  Flame,
  Dumbbell,
  Trophy,
  Activity,
  Zap,
  Droplet,
  User,
  Heart,
  Brain
} from 'lucide-react';

interface GamificationData {
  totalXp: number;
  level: number;
  levelTitle: string;
  currentXp: number;
  nextLevelXp: number;
  streak: number;
  longestStreak: number;
  totalWorkouts: number;
  xpThisWeek: number;
  xpLastWeek: number;
  achievements: { id: string; name: string; icon: string }[];
}

interface Challenge {
  title: string;
  desc: string;
  xp: number;
  icon: string;
  action: string;
}

export function GamificationCard() {
  const [data, setData] = useState<GamificationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [challengeCompleted, setChallengeCompleted] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [currentChallenge, setCurrentChallenge] = useState<Challenge>({
    title: 'Hydration Hero',
    desc: 'Drink at least 8 cups of water today.',
    xp: 25,
    icon: '💧',
    action: 'daily_checkin'
  });

  useEffect(() => {
    fetch('/api/gamification')
      .then((r) => r.json())
      .then((json) => {
        // Guard: only accept a valid shaped response (not an error object)
        if (json && typeof json.totalXp === 'number') {
          setData(json);
        } else {
          // API returned an error shape — use safe zero-state
          setData({
            totalXp: 0,
            level: 1,
            levelTitle: 'RECRUIT',
            currentXp: 0,
            nextLevelXp: 100,
            streak: 0,
            longestStreak: 0,
            totalWorkouts: 0,
            xpThisWeek: 0,
            xpLastWeek: 0,
            achievements: []
          });
        }
      })
      .catch(() =>
        setData({
          totalXp: 0,
          level: 1,
          levelTitle: 'RECRUIT',
          currentXp: 0,
          nextLevelXp: 100,
          streak: 0,
          longestStreak: 0,
          totalWorkouts: 0,
          xpThisWeek: 0,
          xpLastWeek: 0,
          achievements: []
        })
      )
      .finally(() => setLoading(false));

    // Define challenges rotating by day of the week
    const challenges: Challenge[] = [
      {
        title: 'Hydration Hero',
        desc: 'Drink at least 8 cups of water today to stay optimized.',
        xp: 25,
        icon: 'hydration',
        action: 'daily_checkin'
      },
      {
        title: 'Volume Crusher',
        desc: 'Log at least 3 sets of any exercise in your workout today.',
        xp: 50,
        icon: 'strength',
        action: 'workout_completed'
      },
      {
        title: 'Plateau Breaker',
        desc: 'Push your limits: add 2.5kg to any compound movement today.',
        xp: 75,
        icon: 'intensity',
        action: 'challenge_completed'
      },
      {
        title: 'Active Explorer',
        desc: 'Log at least 8,000 steps today to keep your TDEE high.',
        xp: 30,
        icon: 'explorer',
        action: 'daily_checkin'
      },
      {
        title: 'AI Coach Sync',
        desc: 'Ask your AI coach 2 questions about your nutrition or training plans.',
        xp: 20,
        icon: 'coach',
        action: 'daily_checkin'
      },
      {
        title: 'Carb Cycling Champion',
        desc: "Perfectly match your carb intake to today's target.",
        xp: 40,
        icon: 'nutrition',
        action: 'meal_logged'
      },
      {
        title: 'Rest & Recover',
        desc: 'Complete 10 minutes of deep stretching or recovery work.',
        xp: 35,
        icon: 'recovery',
        action: 'daily_checkin'
      }
    ];

    const day = new Date().getDay(); // 0-6
    setCurrentChallenge(challenges[day]);

    // Check localStorage completion state
    const todayStr = new Date().toDateString();
    const completed = localStorage.getItem(`challenge_completed_${todayStr}`) === 'true';
    setChallengeCompleted(completed);
  }, []);

  const handleClaimChallenge = async () => {
    if (challengeCompleted || claiming) return;
    setClaiming(true);

    try {
      const response = await fetch('/api/gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: currentChallenge.action })
      });

      if (!response.ok) throw new Error('Failed to award XP');

      const todayStr = new Date().toDateString();
      localStorage.setItem(`challenge_completed_${todayStr}`, 'true');
      setChallengeCompleted(true);

      // Increment local state statefully to show immediate feedback
      if (data) {
        let newCurrentXp = data.currentXp + currentChallenge.xp;
        let newLevel = data.level;
        let newNextLevelXp = data.nextLevelXp;

        if (newCurrentXp >= newNextLevelXp) {
          newCurrentXp -= newNextLevelXp;
          newLevel += 1;
          newNextLevelXp = Math.floor(newNextLevelXp * 1.5);
          toast.success('LEVEL UP!', {
            description: `You have reached Level ${newLevel}! Keep pushing!`
          });
        }

        setData({
          ...data,
          totalXp: data.totalXp + currentChallenge.xp,
          currentXp: newCurrentXp,
          level: newLevel,
          nextLevelXp: newNextLevelXp,
          xpThisWeek: data.xpThisWeek + currentChallenge.xp
        });
      }

      toast.success('Challenge Completed!', {
        description: `Successfully claimed +${currentChallenge.xp} XP for "${currentChallenge.title}"!`
      });
    } catch (err) {
      console.error(err);
      toast.error('Failed to claim challenge XP. Try again.');
    } finally {
      setClaiming(false);
    }
  };

  const getChallengeIcon = (iconName: string) => {
    switch (iconName) {
      case 'hydration':
        return <Droplet className='text-cyan-400 w-5 h-5 stroke-[2.5]' />;
      case 'strength':
        return <Dumbbell className='text-purple-400 w-5 h-5 stroke-[2.5]' />;
      case 'intensity':
        return <Flame className='text-orange-400 w-5 h-5 stroke-[2.5]' />;
      case 'explorer':
        return <Activity className='text-emerald-400 w-5 h-5 stroke-[2.5]' />;
      case 'coach':
        return <Sparkles className='text-blue-400 w-5 h-5 stroke-[2.5]' />;
      case 'nutrition':
        return <Heart className='text-rose-400 w-5 h-5 stroke-[2.5]' />;
      case 'recovery':
        return <Brain className='text-teal-400 w-5 h-5 stroke-[2.5]' />;
      default:
        return <Award className='text-yellow-400 w-5 h-5 stroke-[2.5]' />;
    }
  };

  if (loading) {
    return (
      <div className='rounded-2xl border border-border/40 bg-card/60 p-6 h-[280px] animate-pulse flex flex-col justify-between'>
        <div className='h-6 w-2/3 bg-muted rounded' />
        <div className='h-10 w-full bg-muted rounded' />
        <div className='h-20 w-full bg-muted rounded' />
      </div>
    );
  }

  if (!data) return null;

  const progressPct = Math.round((data.currentXp / data.nextLevelXp) * 100);
  const xpDiff = data.xpThisWeek - data.xpLastWeek;

  return (
    <div className='rounded-2xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 via-blue-500/5 to-transparent backdrop-blur-sm overflow-hidden flex flex-col justify-between p-5 space-y-4 shadow-[0_8px_32px_rgba(139,92,246,0.08)]'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div>
          <span className='text-[10px] text-purple-400 font-extrabold uppercase tracking-wider'>
            {data.levelTitle}
          </span>
          <h3 className='text-lg font-black text-foreground mt-0.5 flex items-center gap-1.5'>
            <Shield className='text-purple-400 w-4 h-4' />
            <span>Level {data.level}</span>
          </h3>
        </div>
        <Badge className='bg-purple-500/15 text-purple-300 border border-purple-500/20 hover:bg-purple-500/20'>
          {data.totalXp.toLocaleString()} XP
        </Badge>
      </div>

      {/* XP Progress bar */}
      <div className='space-y-1'>
        <div className='flex justify-between text-[9px] font-bold text-muted-foreground/80'>
          <span>{data.currentXp} XP</span>
          <span>
            {data.nextLevelXp - data.currentXp} XP to level {data.level + 1}
          </span>
        </div>
        <Progress value={progressPct} className='h-1.5 bg-purple-500/10' />
      </div>

      {/* Daily Challenge Panel */}
      <div className='rounded-xl border border-purple-500/20 bg-purple-950/20 p-3 space-y-2'>
        <div className='flex items-center justify-between text-[9px] font-bold'>
          <span className='text-purple-400 uppercase tracking-widest flex items-center gap-1'>
            <Zap size={10} /> Daily Challenge
          </span>
          <span className='text-purple-300 font-mono'>+{currentChallenge.xp} XP</span>
        </div>
        <div className='flex gap-2.5 items-start'>
          <div className='p-2 rounded-lg bg-purple-500/10 border border-purple-500/10 shrink-0'>
            {getChallengeIcon(currentChallenge.icon)}
          </div>
          <div className='flex-1 min-w-0'>
            <h4 className='text-xs font-bold leading-tight truncate text-foreground'>
              {currentChallenge.title}
            </h4>
            <p className='text-[10px] text-muted-foreground/80 leading-normal mt-0.5 line-clamp-2'>
              {currentChallenge.desc}
            </p>
          </div>
        </div>
        <Button
          onClick={handleClaimChallenge}
          disabled={challengeCompleted || claiming}
          className={`w-full text-[10px] font-bold h-7 rounded-lg transition-all ${
            challengeCompleted
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/10 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/10'
          }`}
        >
          {claiming
            ? 'Processing...'
            : challengeCompleted
              ? '✓ Completed Today'
              : `Claim +${currentChallenge.xp} XP`}
        </Button>
      </div>

      {/* Weekly Stats Feed */}
      <div className='rounded-xl bg-background/30 p-2.5 border border-border/20 text-[10px] flex justify-between items-center'>
        <div>
          <span className='text-muted-foreground/70 block'>Weekly Activity</span>
          <span className='font-semibold text-foreground'>{data.xpThisWeek} XP earned</span>
        </div>
        {xpDiff >= 0 ? (
          <span className='text-emerald-400 font-bold font-mono'>+{xpDiff} XP vs last week ▲</span>
        ) : (
          <span className='text-muted-foreground/80 font-bold font-mono'>
            {xpDiff} XP vs last week ▼
          </span>
        )}
      </div>

      {/* Grid statistics metrics */}
      <div className='grid grid-cols-3 gap-2 text-center text-xs'>
        <div className='rounded-xl bg-background/30 p-2 border border-border/20 flex flex-col items-center justify-center'>
          <Flame className='text-orange-500 w-4 h-4 stroke-[2.5]' />
          <span className='font-black text-foreground mt-1 tabular-nums'>{data.streak}d</span>
          <span className='text-[9px] text-muted-foreground/60 mt-0.5'>Streak</span>
        </div>
        <div className='rounded-xl bg-background/30 p-2 border border-border/20 flex flex-col items-center justify-center'>
          <Dumbbell className='text-purple-400 w-4 h-4 stroke-[2.5]' />
          <span className='font-black text-foreground mt-1 tabular-nums'>{data.totalWorkouts}</span>
          <span className='text-[9px] text-muted-foreground/60 mt-0.5'>Workouts</span>
        </div>
        <div className='rounded-xl bg-background/30 p-2 border border-border/20 flex flex-col items-center justify-center'>
          <Trophy className='text-yellow-500 w-4 h-4 stroke-[2.5]' />
          <span className='font-black text-foreground mt-1 tabular-nums'>
            {data.longestStreak}d
          </span>
          <span className='text-[9px] text-muted-foreground/60 mt-0.5'>Record</span>
        </div>
      </div>

      {/* Achievements layout without raw emojis */}
      {data.achievements.length > 0 && (
        <div className='space-y-1.5'>
          <p className='text-[9px] font-bold text-muted-foreground/75 uppercase tracking-wider'>
            Recent Badges
          </p>
          <div className='flex flex-wrap gap-1.5'>
            {data.achievements.slice(0, 2).map((a) => (
              <Badge
                key={a.id}
                variant='outline'
                className='text-[9px] font-semibold gap-1.5 py-0.5 bg-background/20 border-border/20 text-muted-foreground'
              >
                <Award size={10} className='text-purple-400' />
                {a.name}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
