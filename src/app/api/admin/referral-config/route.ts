import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import {
  getReferralProgramConfig,
  updateReferralProgramConfig
} from '@/features/admin/api/service';
import { z } from 'zod';

const configUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  maxReferralsPerPartner: z.number().int().nonnegative().optional(),
  minPayoutThresholdUsd: z.number().nonnegative().optional(),
  tierConfig: z
    .record(
      z.string(),
      z.object({
        commissionRate: z.number().min(0).max(1),
        maxReferrals: z.number().int().nonnegative().nullable(),
        unlockThreshold: z.number().int().nonnegative()
      })
    )
    .optional()
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const config = await getReferralProgramConfig();
    return NextResponse.json(config);
  } catch (err) {
    logger.error('[GET_REFERRAL_CONFIG_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch config' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = configUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const config = await updateReferralProgramConfig(session.user.id, parsed.data);
    return NextResponse.json(config);
  } catch (err) {
    logger.error('[PUT_REFERRAL_CONFIG_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update config' }, { status: 500 });
  }
}
