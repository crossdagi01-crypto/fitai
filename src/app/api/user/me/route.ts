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

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        profile: true,
        dietary: true,
        coachAssignment: true,
        mealPlans: {
          where: { status: { not: 'ARCHIVED' } },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            review: true
          }
        },
        trainingPrograms: {
          where: { status: 'active' },
          take: 1
        },
        progressLogs: {
          orderBy: { loggedAt: 'desc' },
          take: 7
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Remove sensitive fields
    const { password: _pw, ...safeUser } = user;

    return NextResponse.json(safeUser);
  } catch (err) {
    logger.error('[USER_ME_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
