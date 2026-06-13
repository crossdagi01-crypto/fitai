import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const ReviewSubmitSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(500).optional(),
    gymId: z.string().optional(),
    foodProviderId: z.string().optional(),
    coachId: z.string().optional()
  })
  .refine((data) => data.gymId || data.foodProviderId || data.coachId, {
    message: 'At least one of gymId, foodProviderId, or coachId must be specified'
  });

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const gymId = searchParams.get('gymId') || undefined;
    const foodProviderId = searchParams.get('foodProviderId') || undefined;
    const coachId = searchParams.get('coachId') || undefined;

    if (!gymId && !foodProviderId && !coachId) {
      return NextResponse.json({ error: 'Missing target entity ID' }, { status: 400 });
    }

    const whereClause: any = {};
    if (gymId) whereClause.gymId = gymId;
    if (foodProviderId) whereClause.foodProviderId = foodProviderId;
    if (coachId) whereClause.coachId = coachId;

    const reviews = await prisma.review.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            name: true,
            image: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? parseFloat((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1))
        : 0;

    return NextResponse.json({
      success: true,
      reviews,
      averageRating,
      totalReviews
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = ReviewSubmitSchema.parse(body);
    const userId = session.user.id;

    let review;
    if (data.gymId) {
      review = await prisma.review.upsert({
        where: {
          userId_gymId: { userId, gymId: data.gymId }
        },
        create: {
          userId,
          gymId: data.gymId,
          rating: data.rating,
          comment: data.comment
        },
        update: {
          rating: data.rating,
          comment: data.comment
        }
      });
    } else if (data.foodProviderId) {
      review = await prisma.review.upsert({
        where: {
          userId_foodProviderId: { userId, foodProviderId: data.foodProviderId }
        },
        create: {
          userId,
          foodProviderId: data.foodProviderId,
          rating: data.rating,
          comment: data.comment
        },
        update: {
          rating: data.rating,
          comment: data.comment
        }
      });
    } else if (data.coachId) {
      review = await prisma.review.upsert({
        where: {
          userId_coachId: { userId, coachId: data.coachId }
        },
        create: {
          userId,
          coachId: data.coachId,
          rating: data.rating,
          comment: data.comment
        },
        update: {
          rating: data.rating,
          comment: data.comment
        }
      });
    }

    return NextResponse.json({ success: true, review });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
