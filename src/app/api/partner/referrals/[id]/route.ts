import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getReferralDeepDive } from '@/features/partner/api/service';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let isPartner = session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    const partner = await prisma.partner.findUnique({
      where: { userId: session.user.id }
    });
    if (partner) {
      isPartner = true;
    }
  }

  if (!isPartner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const deepDive = await getReferralDeepDive(id, session.user.id);
    return NextResponse.json(deepDive);
  } catch (err: any) {
    logger.error('[REFERRAL_DEEPDIVE_GET_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to retrieve referral details' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let isPartner = session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    const partner = await prisma.partner.findUnique({
      where: { userId: session.user.id }
    });
    if (partner) {
      isPartner = true;
    }
  }

  if (!isPartner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const referral = await prisma.referral.findUnique({
      where: { id },
      include: { partner: true }
    });

    if (!referral) {
      return NextResponse.json({ error: 'Referral not found' }, { status: 404 });
    }

    if (referral.partner.userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized access to referral' }, { status: 403 });
    }

    // Toggle the consent state
    const updatedReferral = await prisma.referral.update({
      where: { id },
      data: {
        shareProgressConsent: !referral.shareProgressConsent
      }
    });

    return NextResponse.json({
      success: true,
      shareProgressConsent: updatedReferral.shareProgressConsent
    });
  } catch (err: any) {
    logger.error('[REFERRAL_CONSENT_POST_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to update referral consent' },
      { status: 500 }
    );
  }
}
