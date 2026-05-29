import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// XP values per action
const XP_VALUES: Record<string, number> = {
  workout_completed: 50,
  meal_logged: 20,
  weight_logged: 15,
  streak_bonus: 25,
  challenge_completed: 100,
  achievement_unlocked: 75,
  daily_checkin: 10
};

// Level thresholds (XP required to reach each level)
function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(1.5, level - 1));
}

function getLevelFromXp(totalXp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
} {
  let level = 1;
  let accumulated = 0;
  while (accumulated + xpForLevel(level) <= totalXp) {
    accumulated += xpForLevel(level);
    level++;
  }
  return {
    level,
    currentXp: totalXp - accumulated,
    nextLevelXp: xpForLevel(level)
  };
}

// GET /api/gamification - get user XP, level, achievements, leaderboard rank
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') ?? 'profile';

    if (type === 'leaderboard') {
      // Get top 20 users by XP from progress logs (proxy for engagement)
      const topUsers = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          image: true,
          profile: { select: { currentStreak: true, totalWorkouts: true } },
          _count: { select: { exerciseLogs: true, progressLogs: true } }
        },
        orderBy: { exerciseLogs: { _count: 'desc' } },
        take: 20
      });

      const leaderboard = topUsers.map((u, idx) => ({
        rank: idx + 1,
        userId: u.id,
        name: u.name ?? 'Anonymous',
        image: u.image,
        totalWorkouts: u.profile?.totalWorkouts ?? 0,
        streak: u.profile?.currentStreak ?? 0,
        xp:
          u._count.exerciseLogs * XP_VALUES.workout_completed +
          u._count.progressLogs * XP_VALUES.weight_logged
      }));

      return NextResponse.json({ leaderboard });
    }

    // Profile: compute XP from activity
    const [exerciseLogs, progressLogs, profile] = await Promise.all([
      prisma.exerciseLog.count({ where: { userId: session.user.id } }),
      prisma.progressLog.count({ where: { userId: session.user.id } }),
      prisma.userProfile.findUnique({ where: { userId: session.user.id } })
    ]);

    const totalXp =
      exerciseLogs * XP_VALUES.workout_completed +
      progressLogs * XP_VALUES.weight_logged +
      (profile?.currentStreak ?? 0) * XP_VALUES.streak_bonus;

    const levelInfo = getLevelFromXp(totalXp);

    const levelTitles = [
      'RECRUIT',
      'CHALLENGER',
      'GLADIATOR',
      'WARRIOR',
      'ELITE ATHLETE',
      'CHAMPION',
      'LEGEND',
      'GODMODE'
    ];
    const getLevelTitle = (lvl: number) => {
      if (lvl >= 50) return levelTitles[7];
      if (lvl >= 40) return levelTitles[6];
      if (lvl >= 30) return levelTitles[5];
      if (lvl >= 20) return levelTitles[4];
      if (lvl >= 15) return levelTitles[3];
      if (lvl >= 10) return levelTitles[2];
      if (lvl >= 5) return levelTitles[1];
      return levelTitles[0];
    };

    const levelTitle = getLevelTitle(levelInfo.level);

    // Compute weekly XP
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const [exerciseLogsThisWeek, exerciseLogsLastWeek] = await Promise.all([
      prisma.exerciseLog.count({
        where: { userId: session.user.id, loggedAt: { gte: sevenDaysAgo } }
      }),
      prisma.exerciseLog.count({
        where: { userId: session.user.id, loggedAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo } }
      })
    ]);

    const [progressLogsThisWeek, progressLogsLastWeek] = await Promise.all([
      prisma.progressLog.count({
        where: { userId: session.user.id, loggedAt: { gte: sevenDaysAgo } }
      }),
      prisma.progressLog.count({
        where: { userId: session.user.id, loggedAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo } }
      })
    ]);

    const xpThisWeek =
      exerciseLogsThisWeek * XP_VALUES.workout_completed +
      progressLogsThisWeek * XP_VALUES.weight_logged;
    const xpLastWeek =
      exerciseLogsLastWeek * XP_VALUES.workout_completed +
      progressLogsLastWeek * XP_VALUES.weight_logged;

    // Compute achievements
    const achievements = [];
    if (exerciseLogs >= 1)
      achievements.push({
        id: 'first_workout',
        name: 'First Workout',
        icon: '🏋️',
        unlockedAt: new Date()
      });
    if (exerciseLogs >= 10)
      achievements.push({
        id: 'ten_workouts',
        name: '10 Workouts',
        icon: '💪',
        unlockedAt: new Date()
      });
    if (exerciseLogs >= 100)
      achievements.push({
        id: 'century',
        name: 'Century Club',
        icon: '🏆',
        unlockedAt: new Date()
      });
    if ((profile?.currentStreak ?? 0) >= 7)
      achievements.push({
        id: 'week_streak',
        name: '7-Day Streak',
        icon: '🔥',
        unlockedAt: new Date()
      });
    if ((profile?.currentStreak ?? 0) >= 30)
      achievements.push({
        id: 'month_streak',
        name: '30-Day Streak',
        icon: '⚡',
        unlockedAt: new Date()
      });
    if (progressLogs >= 30)
      achievements.push({
        id: 'consistent_logger',
        name: 'Consistent Logger',
        icon: '📊',
        unlockedAt: new Date()
      });

    return NextResponse.json({
      totalXp,
      ...levelInfo,
      levelTitle,
      xpThisWeek,
      xpLastWeek,
      streak: profile?.currentStreak ?? 0,
      longestStreak: profile?.longestStreak ?? 0,
      totalWorkouts: profile?.totalWorkouts ?? 0,
      achievements
    });
  } catch (err) {
    console.error('[GAMIFICATION_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/gamification - award XP for an action
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action } = await req.json();
    const xp = XP_VALUES[action];
    if (!xp) {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }

    return NextResponse.json({ success: true, xpAwarded: xp, action });
  } catch (err) {
    console.error('[GAMIFICATION_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
