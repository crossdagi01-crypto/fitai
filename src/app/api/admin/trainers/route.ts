import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logAdminAudit } from '@/features/admin/api/service';

// GET /api/admin/trainers - list active coaches
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const coaches = await prisma.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          { role: 'COACH' },
          {
            coachProfile: {
              status: 'APPROVED'
            }
          }
        ]
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        walletBalance: true,
        reviewsAsCoach: {
          select: {
            rating: true
          }
        },
        coachProfile: {
          select: {
            commissionRate: true,
            monthlyPrice: true,
            payoutMethod: true,
            payoutDetails: true
          }
        },
        coachAssignmentsAsCoach: {
          select: {
            id: true
          }
        }
      },
      orderBy: { name: 'asc' }
    });

    const formatted = coaches.map((c) => {
      const totalReviews = c.reviewsAsCoach.length;
      const averageRating =
        totalReviews > 0
          ? parseFloat(
              (c.reviewsAsCoach.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
            )
          : 5.0;
      return {
        id: c.id,
        name: c.name || 'Unnamed Coach',
        email: c.email,
        image: c.image || null,
        walletBalance: c.walletBalance || 0,
        commissionRate: c.coachProfile?.commissionRate ?? 0.8,
        monthlyPrice: c.coachProfile?.monthlyPrice ?? 1500.0,
        clientCount: c.coachAssignmentsAsCoach.length,
        payoutMethod: c.coachProfile?.payoutMethod || null,
        payoutDetails: c.coachProfile?.payoutDetails || null,
        averageRating,
        totalReviews
      };
    });

    return NextResponse.json({ success: true, trainers: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// POST /api/admin/trainers - register a new coach/trainer
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const { name, email, password, commissionRate, payoutMethod, payoutDetails, monthlyPrice } =
      body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Name, email, and password are required' },
        { status: 400 }
      );
    }

    const emailNormalized = email.toLowerCase().trim();

    // Check if email already exists (active or soft-deleted)
    const existingUser = await prisma.user.findUnique({
      where: { email: emailNormalized }
    });

    if (existingUser) {
      if (existingUser.deletedAt) {
        // Restore soft-deleted user as COACH
        const updatedUser = await prisma.$transaction(async (tx) => {
          const usr = await tx.user.update({
            where: { id: existingUser.id },
            data: {
              name,
              password: await bcrypt.hash(password, 10),
              role: 'COACH',
              deletedAt: null
            }
          });

          const profile = await tx.coachProfile.upsert({
            where: { userId: usr.id },
            create: {
              userId: usr.id,
              commissionRate: commissionRate !== undefined ? parseFloat(commissionRate) : 0.8,
              monthlyPrice: monthlyPrice !== undefined ? parseFloat(monthlyPrice) : 1500.0,
              payoutMethod: payoutMethod || null,
              payoutDetails: payoutDetails || null
            },
            update: {
              commissionRate: commissionRate !== undefined ? parseFloat(commissionRate) : 0.8,
              monthlyPrice: monthlyPrice !== undefined ? parseFloat(monthlyPrice) : 1500.0,
              payoutMethod: payoutMethod || null,
              payoutDetails: payoutDetails || null
            }
          });

          return { usr, profile };
        });

        // Audit Log
        await logAdminAudit({
          adminUserId: session.user.id,
          action: 'RESTORE_COACH',
          targetType: 'User',
          targetId: updatedUser.usr.id,
          details: { name, email: emailNormalized }
        });

        return NextResponse.json({ success: true, trainer: updatedUser.usr });
      }
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const rate = commissionRate !== undefined ? parseFloat(commissionRate) : 0.8;

    if (isNaN(rate) || rate < 0.1 || rate > 0.95) {
      return NextResponse.json(
        { error: 'Commission rate must be between 0.1 and 0.95' },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email: emailNormalized,
          password: hashedPassword,
          role: 'COACH'
        }
      });

      const profile = await tx.coachProfile.create({
        data: {
          userId: newUser.id,
          commissionRate: rate,
          monthlyPrice: monthlyPrice !== undefined ? parseFloat(monthlyPrice) : 1500.0,
          payoutMethod: payoutMethod || null,
          payoutDetails: payoutDetails || null
        }
      });

      return { user: newUser, profile };
    });

    // Audit Log
    await logAdminAudit({
      adminUserId: session.user.id,
      action: 'CREATE_COACH',
      targetType: 'User',
      targetId: result.user.id,
      details: {
        name,
        email: emailNormalized,
        commissionRate: rate
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Trainer account created successfully.',
      trainer: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/admin/trainers - soft-delete a coach/trainer
export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const coachId = searchParams.get('id');

    if (!coachId) {
      return NextResponse.json({ error: 'Missing trainer ID' }, { status: 400 });
    }

    const coach = await prisma.user.findFirst({
      where: {
        id: coachId,
        deletedAt: null,
        OR: [{ role: 'COACH' }, { coachProfile: { isNot: null } }]
      }
    });

    if (!coach) {
      return NextResponse.json({ error: 'Trainer not found' }, { status: 404 });
    }

    // Soft delete the trainer
    const deletedCoach = await prisma.user.update({
      where: { id: coachId },
      data: {
        deletedAt: new Date()
      }
    });

    // Audit Log
    await logAdminAudit({
      adminUserId: session.user.id,
      action: 'DELETE_COACH',
      targetType: 'User',
      targetId: coachId,
      details: {
        coachName: coach.name,
        coachEmail: coach.email
      }
    });

    return NextResponse.json({
      success: true,
      message: `Trainer ${coach.name} has been soft-deleted.`
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
