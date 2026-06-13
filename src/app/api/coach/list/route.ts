import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const coachProfiles = await prisma.coachProfile.findMany({
      where: {
        status: 'APPROVED',
        user: {
          deletedAt: null
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            reviewsAsCoach: {
              select: {
                rating: true
              }
            }
          }
        }
      }
    });

    const formatted = coachProfiles.map((profile) => {
      const u = profile.user;
      const totalReviews = u.reviewsAsCoach?.length ?? 0;
      const averageRating =
        totalReviews > 0
          ? parseFloat(
              (u.reviewsAsCoach.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
            )
          : 5.0;
      return {
        id: u.id,
        name: profile.fullName || u.name || 'Unnamed Coach',
        email: profile.email || u.email,
        image: u.image || null,
        averageRating,
        totalReviews,
        monthlyPrice: profile.monthlyPrice ?? 1500.0,
        isVerified: profile.isVerifiedProfessional
      };
    });

    return NextResponse.json({ coaches: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
