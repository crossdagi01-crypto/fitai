import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import {
  approvePartnershipApplication,
  rejectPartnershipApplication,
  generateReferralCode
} from '@/lib/partnership-program';
import { z } from 'zod';

const ApproveSchema = z.object({
  applicationId: z.string(),
  action: z.enum(['approve', 'reject']),
  tier: z.enum(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM']).optional(),
  commissionRate: z.number().min(0.05).max(0.5).optional(),
  customReferralCode: z.string().optional(),
  notes: z.string().max(500).optional(),
  reason: z.string().max(500).optional()
});

// POST /api/admin/partners/approve - approve or reject partner application
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const data = ApproveSchema.parse(body);

    if (data.action === 'approve') {
      const { prisma } = await import('@/lib/prisma');
      const application = await prisma.partnerApplication.findUnique({
        where: { id: data.applicationId },
        include: { user: { select: { name: true } } }
      });

      if (!application) {
        return NextResponse.json({ error: 'Application not found' }, { status: 404 });
      }

      const referralCode = data.customReferralCode ?? generateReferralCode(application.fullName);

      const partner = await approvePartnershipApplication(data.applicationId, session.user.id, {
        applicationId: data.applicationId,
        adminId: session.user.id,
        status: 'approved',
        tier: data.tier ?? 'BRONZE',
        commissionRate: data.commissionRate ?? 0.15,
        customReferralCode: referralCode,
        notes: data.notes ?? ''
      });

      // Update user role to PARTNER
      await prisma.user.update({
        where: { id: application.userId },
        data: { role: 'PARTNER' }
      });

      return NextResponse.json({ success: true, partner });
    }

    if (data.action === 'reject') {
      await rejectPartnershipApplication(
        data.applicationId,
        session.user.id,
        data.reason ?? 'Application did not meet requirements'
      );
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[ADMIN_PARTNER_APPROVE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to process application' }, { status: 500 });
  }
}

// GET /api/admin/partners/approve - list pending applications
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') ?? 'pending';
    const limit = parseInt(searchParams.get('limit') ?? '20');
    const offset = parseInt(searchParams.get('offset') ?? '0');

    const { prisma } = await import('@/lib/prisma');

    const [applications, total] = await Promise.all([
      prisma.partnerApplication.findMany({
        where: { status },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        include: {
          user: { select: { id: true, email: true, name: true, image: true } }
        }
      }),
      prisma.partnerApplication.count({ where: { status } })
    ]);

    return NextResponse.json({ applications, total, limit, offset });
  } catch (err) {
    logger.error('[ADMIN_PARTNER_APPROVE_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
