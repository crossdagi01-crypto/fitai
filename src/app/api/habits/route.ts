import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const CheckinSchema = z.object({
  mood: z.number().min(1).max(10),
  energyLevel: z.number().min(1).max(10),
  sleepQuality: z.number().min(1).max(10),
  stressLevel: z.number().min(1).max(10),
  hydrationCups: z.number().min(0).max(30),
  notes: z.string().max(500).optional()
});

// GET /api/habits - get check-in history and streaks
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const days = parseInt(searchParams.get('days') ?? '30');

    const since = new Date();
    since.setDate(since.getDate() - days);

    // Use DailyCheckIn as the primary check-in store
    const checkins = await prisma.dailyCheckIn.findMany({
      where: { userId: session.user.id, createdAt: { gte: since } },
      orderBy: { createdAt: 'desc' }
    });

    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
      select: { currentStreak: true, longestStreak: true }
    });

    // Compute check-in streak from checkins
    const checkinStreak = computeCheckinStreak(checkins.map((c) => ({ loggedAt: c.createdAt })));

    return NextResponse.json({
      checkins: checkins.map((c) => ({
        id: c.id,
        date: c.createdAt,
        mood: c.mood,
        energyLevel: c.energyLevel,
        sleepQuality: c.sleepQuality,
        stressLevel: c.stressLevel,
        hydrationCups: c.hydration,
        notes: c.notes
      })),
      streaks: {
        workoutStreak: profile?.currentStreak ?? 0,
        longestWorkoutStreak: profile?.longestStreak ?? 0,
        checkinStreak
      }
    });
  } catch (err) {
    logger.error('[HABITS_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/habits - submit daily check-in
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = CheckinSchema.parse(body);

    // Check if already checked in today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const existingCheckin = await prisma.dailyCheckIn.findFirst({
      where: { userId: session.user.id, createdAt: { gte: today, lt: tomorrow } }
    });

    const checkin = existingCheckin
      ? await prisma.dailyCheckIn.update({
          where: { id: existingCheckin.id },
          data: {
            mood: data.mood,
            energyLevel: data.energyLevel,
            sleepQuality: data.sleepQuality,
            stressLevel: data.stressLevel,
            hydration: data.hydrationCups,
            notes: data.notes ?? null
          }
        })
      : await prisma.dailyCheckIn.create({
          data: {
            userId: session.user.id,
            mood: data.mood,
            energyLevel: data.energyLevel,
            sleepQuality: data.sleepQuality,
            stressLevel: data.stressLevel,
            hydration: data.hydrationCups,
            notes: data.notes ?? null
          }
        });

    // Also sync to ProgressLog for backward compatibility (e.g. progress charts)
    const existingProgress = await prisma.progressLog.findFirst({
      where: { userId: session.user.id, loggedAt: { gte: today, lt: tomorrow } }
    });

    const sleepHours = data.sleepQuality ? (data.sleepQuality / 10) * 9 : null;

    if (existingProgress) {
      await prisma.progressLog.update({
        where: { id: existingProgress.id },
        data: {
          moodScore: data.mood,
          energyLevel: data.energyLevel,
          sleepHours,
          waterCups: data.hydrationCups,
          notes: data.notes ?? null
        }
      });
    } else {
      await prisma.progressLog.create({
        data: {
          userId: session.user.id,
          moodScore: data.mood,
          energyLevel: data.energyLevel,
          sleepHours,
          waterCups: data.hydrationCups,
          notes: data.notes ?? null
        }
      });
    }

    return NextResponse.json({ success: true, checkinId: checkin.id });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[HABITS_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function computeCheckinStreak(logs: { loggedAt: Date }[]): number {
  if (logs.length === 0) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let streak = 0;
  let checkDate = new Date(today);

  const logDates = new Set(
    logs.map((l) => {
      const d = new Date(l.loggedAt);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );

  while (logDates.has(checkDate.getTime())) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}
