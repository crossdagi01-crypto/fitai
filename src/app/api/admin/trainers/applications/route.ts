import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAdminAudit } from '@/features/admin/api/service';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const applications = await prisma.coachProfile.findMany({
      where: { status: 'PENDING' },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            image: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ success: true, applications });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { action, coachId } = await req.json();

    if (!coachId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
    }

    const profile = await prisma.coachProfile.findUnique({
      where: { userId: coachId },
      include: { user: true }
    });

    if (!profile) {
      return NextResponse.json({ error: 'Coach application profile not found' }, { status: 404 });
    }

    if (action === 'approve') {
      // Fetch target user's current role to prevent self-demotion or demoting other admins
      const targetUser = await prisma.user.findUnique({
        where: { id: coachId },
        select: { role: true }
      });

      const newRole = targetUser?.role === 'ADMIN' ? 'ADMIN' : 'COACH';

      await prisma.$transaction([
        prisma.coachProfile.update({
          where: { userId: coachId },
          data: { status: 'APPROVED' }
        }),
        prisma.user.update({
          where: { id: coachId },
          data: { role: newRole, roleUpdatedAt: new Date() }
        })
      ]);

      await logAdminAudit({
        adminUserId: session.user.id,
        action: 'APPROVE_COACH_APPLICATION',
        targetType: 'User',
        targetId: coachId,
        details: {
          name: profile.fullName || profile.user.name,
          email: profile.email || profile.user.email
        }
      });

      return NextResponse.json({ success: true, message: 'Coach application approved.' });
    } else {
      await prisma.coachProfile.update({
        where: { userId: coachId },
        data: { status: 'REJECTED' }
      });

      await logAdminAudit({
        adminUserId: session.user.id,
        action: 'REJECT_COACH_APPLICATION',
        targetType: 'User',
        targetId: coachId,
        details: {
          name: profile.fullName || profile.user.name,
          email: profile.email || profile.user.email
        }
      });

      return NextResponse.json({ success: true, message: 'Coach application rejected.' });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
