import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateReferralCode } from '@/lib/partnership-program';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    // Check if user already has a partner account
    const existingPartner = await prisma.partner.findUnique({
      where: { userId }
    });

    if (existingPartner) {
      return NextResponse.json({ error: 'User already has a partner account' }, { status: 409 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, role: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const name = user.name || 'FitLife Member';
    const email = user.email;

    // Generate unique referral code
    let referralCode = generateReferralCode(name);

    // Check if the generated code is unique
    let attempts = 0;
    while (attempts < 5) {
      const exists = await prisma.partner.findFirst({
        where: { referralCode }
      });
      if (!exists) break;
      referralCode = generateReferralCode(name);
      attempts++;
    }

    // Create the partner record (base Bronze tier)
    const partner = await prisma.partner.create({
      data: {
        userId,
        name,
        email,
        referralCode,
        tier: 'BRONZE',
        commissionRate: 0.15,
        monthlyTarget: 0,
        payoutMethod: 'chapa',
        customBrandingAssets: {}
      }
    });

    // Update user role to PARTNER (unless they are ADMIN)
    if (user.role !== 'ADMIN') {
      await prisma.user.update({
        where: { id: userId },
        data: { role: 'PARTNER' }
      });
    }

    return NextResponse.json({
      success: true,
      referralCode,
      partner
    });
  } catch (err: any) {
    logger.error('[PARTNER_INSTANT_CODE_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to generate instant invite code' },
      { status: 500 }
    );
  }
}
