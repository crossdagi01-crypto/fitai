import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

// POST /api/admin/coaches/[id]/verify — Grant verified badge to a coach
// PATCH /api/admin/coaches/[id]/verify — Revoke verified badge from a coach
// GET  /api/admin/coaches/[id]/verify — Get current verification status

type Params = { params: Promise<{ id: string }> };

async function requireAdmin(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') return null;
  return session;
}

export async function GET(req: NextRequest, { params }: Params) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id: coachProfileId } = await params;

  try {
    const profile = await prisma.coachProfile.findUnique({
      where: { id: coachProfileId },
      select: {
        id: true,
        isVerifiedProfessional: true,
        verifiedAt: true,
        fullName: true,
        email: true,
        status: true
      }
    });

    if (!profile) return NextResponse.json({ error: 'Coach profile not found' }, { status: 404 });

    const record = await prisma.coachVerification.findUnique({
      where: { coachProfileId }
    });

    return NextResponse.json({
      coachProfileId,
      isVerifiedProfessional: profile.isVerifiedProfessional,
      verifiedAt: profile.verifiedAt,
      verification: record
    });
  } catch (err) {
    logger.error('[COACH_VERIFY_GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id: coachProfileId } = await params;
  const body = await req.json().catch(() => ({}));
  const notes = typeof body.notes === 'string' ? body.notes : undefined;

  try {
    const profile = await prisma.coachProfile.findUnique({
      where: { id: coachProfileId }
    });
    if (!profile) return NextResponse.json({ error: 'Coach profile not found' }, { status: 404 });
    if (profile.isVerifiedProfessional) {
      return NextResponse.json({ error: 'Already verified' }, { status: 409 });
    }

    const now = new Date();

    await prisma.$transaction([
      prisma.coachProfile.update({
        where: { id: coachProfileId },
        data: { isVerifiedProfessional: true, verifiedAt: now }
      }),
      prisma.coachVerification.upsert({
        where: { coachProfileId },
        create: {
          coachProfileId,
          verifiedById: session.user.id,
          notes,
          grantedAt: now
        },
        update: {
          verifiedById: session.user.id,
          notes,
          grantedAt: now,
          revokedAt: null,
          revokedById: null
        }
      }),
      prisma.adminAuditLog.create({
        data: {
          adminUserId: session.user.id,
          action: 'VERIFY_COACH',
          targetType: 'CoachProfile',
          targetId: coachProfileId,
          details: { notes }
        }
      })
    ]);

    logger.info('[COACH_VERIFY] Badge granted', { coachProfileId, adminId: session.user.id });
    return NextResponse.json({ success: true, isVerifiedProfessional: true, verifiedAt: now });
  } catch (err) {
    logger.error('[COACH_VERIFY_POST]', err);
    return NextResponse.json({ error: 'Failed to grant verified badge' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { id: coachProfileId } = await params;
  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === 'string' ? body.reason : undefined;

  try {
    const profile = await prisma.coachProfile.findUnique({ where: { id: coachProfileId } });
    if (!profile) return NextResponse.json({ error: 'Coach profile not found' }, { status: 404 });
    if (!profile.isVerifiedProfessional) {
      return NextResponse.json({ error: 'Coach is not verified' }, { status: 409 });
    }

    const now = new Date();

    await prisma.$transaction([
      prisma.coachProfile.update({
        where: { id: coachProfileId },
        data: { isVerifiedProfessional: false, verifiedAt: null }
      }),
      prisma.coachVerification.update({
        where: { coachProfileId },
        data: { revokedAt: now, revokedById: session.user.id, notes: reason }
      }),
      prisma.adminAuditLog.create({
        data: {
          adminUserId: session.user.id,
          action: 'REVOKE_COACH_VERIFICATION',
          targetType: 'CoachProfile',
          targetId: coachProfileId,
          details: { reason }
        }
      })
    ]);

    logger.info('[COACH_VERIFY] Badge revoked', { coachProfileId, adminId: session.user.id });
    return NextResponse.json({ success: true, isVerifiedProfessional: false });
  } catch (err) {
    logger.error('[COACH_VERIFY_PATCH]', err);
    return NextResponse.json({ error: 'Failed to revoke verified badge' }, { status: 500 });
  }
}
