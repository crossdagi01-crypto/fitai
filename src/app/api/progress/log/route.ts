import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const LogSchema = z.object({
  weightKg: z.number().min(30).max(300).nullable(),
  bodyFatPct: z.number().min(3).max(60).nullable(),
  energyLevel: z.number().min(1).max(5).nullable(),
  sleepHours: z.number().min(0).max(24).nullable(),
  waterCups: z.number().min(0).max(30).nullable(),
  moodScore: z.number().min(1).max(5).nullable(),
  notes: z.string().max(500).optional(),
  // Body measurements
  chestCm: z.number().min(30).max(200).nullable().optional(),
  waistCm: z.number().min(30).max(200).nullable().optional(),
  hipsCm: z.number().min(30).max(200).nullable().optional(),
  armsCm: z.number().min(10).max(100).nullable().optional(),
  thighsCm: z.number().min(20).max(150).nullable().optional(),
  photoUrl: z.string().url().nullable().optional()
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = LogSchema.parse(body);

    // Check if already logged today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const existing = await prisma.progressLog.findFirst({
      where: { userId: session.user.id, loggedAt: { gte: today, lt: tomorrow } }
    });

    const log = existing
      ? await prisma.progressLog.update({
          where: { id: existing.id },
          data: { ...data, notes: data.notes ?? null }
        })
      : await prisma.progressLog.create({
          data: { userId: session.user.id, ...data, notes: data.notes ?? null }
        });

    // Update profile weight if provided
    if (data.weightKg) {
      await prisma.userProfile.updateMany({
        where: { userId: session.user.id },
        data: { weightKg: data.weightKg }
      });
    }

    return NextResponse.json({ success: true, logId: log.id });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[PROGRESS_LOG_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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

    const logs = await prisma.progressLog.findMany({
      where: { userId: session.user.id, loggedAt: { gte: since } },
      orderBy: { loggedAt: 'asc' }
    });

    return NextResponse.json({ logs });
  } catch (err) {
    logger.error('[PROGRESS_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
