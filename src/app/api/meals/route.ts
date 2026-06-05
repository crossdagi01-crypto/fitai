import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

// GET /api/meals?week=1  — fetch meal plan for a given week
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const week = req.nextUrl.searchParams.get('week');

    const plan = await prisma.mealPlan.findFirst({
      where: {
        userId: session.user.id,
        ...(week ? { weekNumber: Number(week) } : {}),
        status: { not: 'ARCHIVED' }
      },
      orderBy: { createdAt: 'desc' },
      include: {
        meals: {
          orderBy: [{ dayNumber: 'asc' }, { mealNumber: 'asc' }],
          include: { foods: true }
        },
        review: true
      }
    });

    if (!plan) {
      return NextResponse.json({ plan: null });
    }

    return NextResponse.json({ plan });
  } catch (err) {
    logger.error('[MEALS_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
