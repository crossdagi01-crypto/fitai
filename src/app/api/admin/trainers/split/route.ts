import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAdminAudit } from '@/features/admin/api/service';

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { coachId, commissionRate } = await req.json();

    if (!coachId || commissionRate === undefined) {
      return NextResponse.json({ error: 'Missing coachId or commissionRate' }, { status: 400 });
    }

    const rate = parseFloat(commissionRate);
    if (isNaN(rate) || rate < 0 || rate > 1) {
      return NextResponse.json(
        { error: 'Commission rate must be a decimal between 0 and 1' },
        { status: 400 }
      );
    }

    // Ensure coach user exists
    const coachUser = await prisma.user.findFirst({
      where: {
        id: coachId,
        OR: [{ role: 'COACH' }, { role: 'ADMIN' }]
      }
    });

    if (!coachUser) {
      return NextResponse.json(
        { error: 'Trainer not found or user is not a coach/admin' },
        { status: 404 }
      );
    }

    // Upsert CoachProfile
    const profile = await prisma.coachProfile.upsert({
      where: { userId: coachId },
      create: {
        userId: coachId,
        commissionRate: rate
      },
      update: {
        commissionRate: rate
      }
    });

    // Log admin audit activity
    await logAdminAudit({
      adminUserId: session.user.id,
      action: 'UPDATE_COACH_SPLIT',
      targetType: 'CoachProfile',
      targetId: profile.id,
      details: {
        coachId,
        coachName: coachUser.name,
        newSplitRate: rate
      }
    });

    return NextResponse.json({
      success: true,
      message: `Commission rate updated successfully.`,
      profile
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
