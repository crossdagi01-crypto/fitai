import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { liked } = body;

    if (typeof liked !== 'boolean') {
      return NextResponse.json({ error: 'Missing or invalid "liked" field' }, { status: 400 });
    }

    // Check if the food exists
    const food = await prisma.food.findUnique({
      where: { id }
    });

    if (!food) {
      return NextResponse.json({ error: 'Food not found' }, { status: 404 });
    }

    // Toggle user preference
    const preference = await prisma.foodPreference.upsert({
      where: {
        userId_foodId: {
          userId: session.user.id,
          foodId: id
        }
      },
      update: { liked },
      create: {
        userId: session.user.id,
        foodId: id,
        liked
      }
    });

    return NextResponse.json({ success: true, preference });
  } catch (err) {
    logger.error('[FOOD_LIKE_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
