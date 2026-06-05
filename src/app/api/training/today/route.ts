import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const todaySession = await prisma.trainingSession.findFirst({
      where: {
        userId: session.user.id,
        scheduledDate: { gte: today, lt: tomorrow },
        status: { in: ['SCHEDULED', 'IN_PROGRESS'] }
      },
      include: {
        exercises: { orderBy: { orderIndex: 'asc' } },
        logs: true
      }
    });

    if (!todaySession) {
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weekSessions = await prisma.trainingSession.findMany({
        where: {
          userId: session.user.id,
          scheduledDate: { gte: weekStart, lt: weekEnd }
        },
        orderBy: { scheduledDate: 'asc' },
        select: {
          id: true,
          scheduledDate: true,
          sessionType: true,
          status: true,
          durationMin: true
        }
      });

      return NextResponse.json({ session: null, weekSchedule: weekSessions });
    }

    return NextResponse.json({ session: todaySession, weekSchedule: [] });
  } catch (err) {
    logger.error('[TRAINING_TODAY_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
