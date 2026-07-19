import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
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
      // Get top 20 users by XP using real UserXp database table
      const topXpRecords = await prisma.userXp.findMany({
        orderBy: { xpTotal: 'desc' },
        take: 20,
        include: {
          user: {
            select: {
              name: true,
              image: true,
              profile: {
                select: {
                  currentStreak: true,
                  totalWorkouts: true
                }
              }
            }
          }
        }
      });

      const leaderboard = topXpRecords.map((record, idx) => ({
        rank: idx + 1,
        userId: record.userId,
        name: record.user?.name ?? 'Anonymous',
        image: record.user?.image,
        totalWorkouts: record.user?.profile?.totalWorkouts ?? 0,
        streak: record.user?.profile?.currentStreak ?? 0,
        xp: record.xpTotal
      }));

      return NextResponse.json({ leaderboard });
    }

    // Profile: Retrieve or Backfill user XP & Level
    let userXp = await prisma.userXp.findUnique({
      where: { userId: session.user.id }
    });

    if (!userXp) {
      // Backfill: compute historical XP from previous logs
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

      userXp = await prisma.userXp.create({
        data: {
          userId: session.user.id,
          xpTotal: totalXp,
          level: levelInfo.level,
          xpCurrent: levelInfo.currentXp
        }
      });

      // Write default achievements based on historical counts
      const achievementsToInsert = [];
      if (exerciseLogs >= 1) {
        achievementsToInsert.push({
          userId: session.user.id,
          achievementId: 'first_workout',
          name: 'First Workout',
          description: 'Completed your first logged workout session!',
          iconUrl: '🏋️'
        });
      }
      if (exerciseLogs >= 10) {
        achievementsToInsert.push({
          userId: session.user.id,
          achievementId: 'ten_workouts',
          name: '10 Workouts',
          description: 'Logged 10 active workout sessions!',
          iconUrl: '💪'
        });
      }
      if (exerciseLogs >= 100) {
        achievementsToInsert.push({
          userId: session.user.id,
          achievementId: 'century',
          name: 'Century Club',
          description: 'Reached 100 logged workouts!',
          iconUrl: '🏆'
        });
      }
      if ((profile?.currentStreak ?? 0) >= 7) {
        achievementsToInsert.push({
          userId: session.user.id,
          achievementId: 'week_streak',
          name: '7-Day Streak',
          description: 'Maintained a 7-day streak!',
          iconUrl: '🔥'
        });
      }

      for (const ach of achievementsToInsert) {
        await prisma.userAchievement.upsert({
          where: {
            userId_achievementId: {
              userId: session.user.id,
              achievementId: ach.achievementId
            }
          },
          update: {},
          create: ach
        });
      }

      // Create a backfill transaction log
      if (totalXp > 0) {
        await prisma.xpTransaction.create({
          data: {
            userId: session.user.id,
            actionType: 'BACKFILL_SYNC',
            xpAmount: totalXp
          }
        });
      }
    }

    const levelInfo = getLevelFromXp(userXp.xpTotal);
    const levelTitle = getLevelTitle(levelInfo.level);

    // Compute weekly XP from actual transactions
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const [txsThisWeek, txsLastWeek] = await Promise.all([
      prisma.xpTransaction.findMany({
        where: {
          userId: session.user.id,
          createdAt: { gte: sevenDaysAgo }
        }
      }),
      prisma.xpTransaction.findMany({
        where: {
          userId: session.user.id,
          createdAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo }
        }
      })
    ]);

    const xpThisWeek = txsThisWeek.reduce((sum, tx) => sum + tx.xpAmount, 0);
    const xpLastWeek = txsLastWeek.reduce((sum, tx) => sum + tx.xpAmount, 0);

    // Pull achievements from database
    const dbAchievements = await prisma.userAchievement.findMany({
      where: { userId: session.user.id }
    });

    const achievements = dbAchievements.map((a) => ({
      id: a.achievementId,
      name: a.name,
      description: a.description ?? 'Unlocked milestone achievement',
      icon: a.iconUrl ?? '🏅',
      unlockedAt: a.unlockedAt,
      earnedAt: a.unlockedAt.toISOString(),
      xpReward: a.achievementId.includes('century')
        ? 500
        : a.achievementId.includes('ten')
          ? 150
          : 75,
      category: a.achievementId.includes('streak') ? 'streak' : 'workout'
    }));

    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id }
    });

    return NextResponse.json({
      totalXp: userXp.xpTotal,
      level: levelInfo.level,
      currentXp: levelInfo.currentXp,
      nextLevelXp: levelInfo.nextLevelXp,
      levelTitle,
      xpThisWeek,
      xpLastWeek,
      streak: profile?.currentStreak ?? 0,
      longestStreak: profile?.longestStreak ?? 0,
      totalWorkouts: profile?.totalWorkouts ?? 0,
      achievements
    });
  } catch (err: any) {
    // DB offline — return zeroed gamification profile so UI renders
    const msg = err?.message ?? '';
    if (
      msg.includes('ENOTFOUND') ||
      msg.includes('tenant/user') ||
      msg.includes("Can't reach database server") ||
      msg.includes('connect ECONNREFUSED')
    ) {
      return NextResponse.json({
        totalXp: 0,
        level: 1,
        currentXp: 0,
        nextLevelXp: 100,
        levelTitle: 'RECRUIT',
        xpThisWeek: 0,
        xpLastWeek: 0,
        streak: 0,
        longestStreak: 0,
        totalWorkouts: 0,
        achievements: []
      });
    }
    logger.error('[GAMIFICATION_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/gamification - award XP for an action with database persistence
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action } = await req.json();
    const xpAwarded = XP_VALUES[action];
    if (!xpAwarded) {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }

    // 1. Create XP transaction record
    await prisma.xpTransaction.create({
      data: {
        userId: session.user.id,
        actionType: action.toUpperCase(),
        xpAmount: xpAwarded
      }
    });

    // 2. Fetch or create UserXp
    let userXp = await prisma.userXp.findUnique({
      where: { userId: session.user.id }
    });

    if (!userXp) {
      userXp = await prisma.userXp.create({
        data: {
          userId: session.user.id,
          xpTotal: xpAwarded,
          level: 1,
          xpCurrent: xpAwarded
        }
      });
    } else {
      const newTotalXp = userXp.xpTotal + xpAwarded;
      const levelInfo = getLevelFromXp(newTotalXp);

      userXp = await prisma.userXp.update({
        where: { id: userXp.id },
        data: {
          xpTotal: newTotalXp,
          level: levelInfo.level,
          xpCurrent: levelInfo.currentXp
        }
      });
    }

    const levelInfo = getLevelFromXp(userXp.xpTotal);
    const levelTitle = getLevelTitle(levelInfo.level);

    // 3. Check for any milestones to unlock achievements
    const [exerciseLogs, progressLogs] = await Promise.all([
      prisma.exerciseLog.count({ where: { userId: session.user.id } }),
      prisma.progressLog.count({ where: { userId: session.user.id } })
    ]);

    const achievementsUnlocked: string[] = [];

    const checkAndUnlock = async (id: string, name: string, desc: string, icon: string) => {
      const existing = await prisma.userAchievement.findUnique({
        where: {
          userId_achievementId: {
            userId: session.user.id,
            achievementId: id
          }
        }
      });
      if (!existing) {
        await prisma.userAchievement.create({
          data: {
            userId: session.user.id,
            achievementId: id,
            name,
            description: desc,
            iconUrl: icon
          }
        });
        achievementsUnlocked.push(name);

        // Award extra XP for achievement unlock!
        await prisma.xpTransaction.create({
          data: {
            userId: session.user.id,
            actionType: 'ACHIEVEMENT_UNLOCKED',
            xpAmount: XP_VALUES.achievement_unlocked
          }
        });

        const latestXp = await prisma.userXp.findUnique({ where: { userId: session.user.id } });
        if (latestXp) {
          const addedTotal = latestXp.xpTotal + XP_VALUES.achievement_unlocked;
          const updatedLevel = getLevelFromXp(addedTotal);
          await prisma.userXp.update({
            where: { id: latestXp.id },
            data: {
              xpTotal: addedTotal,
              level: updatedLevel.level,
              xpCurrent: updatedLevel.currentXp
            }
          });
        }
      }
    };

    if (exerciseLogs >= 1) {
      await checkAndUnlock(
        'first_workout',
        'First Workout',
        'Logged your first workout session!',
        '🏋️'
      );
    }
    if (exerciseLogs >= 10) {
      await checkAndUnlock(
        'ten_workouts',
        '10 Workouts',
        'Logged 10 active workout sessions!',
        '💪'
      );
    }
    if (exerciseLogs >= 100) {
      await checkAndUnlock('century', 'Century Club', 'Reached 100 logged workouts!', '🏆');
    }

    return NextResponse.json({
      success: true,
      xpAwarded,
      newTotalXp: userXp.xpTotal,
      newLevel: levelInfo.level,
      levelTitle,
      achievementsUnlocked
    });
  } catch (err: any) {
    // DB offline — return graceful no-op so the UI doesn't break
    const msg = err?.message ?? '';
    if (
      msg.includes('ENOTFOUND') ||
      msg.includes('tenant/user') ||
      msg.includes("Can't reach database server") ||
      msg.includes('connect ECONNREFUSED')
    ) {
      return NextResponse.json({ success: false, offline: true, xpAwarded: 0 });
    }
    logger.error('[GAMIFICATION_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
