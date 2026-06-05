/**
 * GET  /api/admin/partners       — paginated partner list with financials
 * POST /api/admin/partners/[id]/payout  — approve payout for a partner+month
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import {
  getPartnersPaginated,
  approvePartnerPayout,
  updatePartnerReferralOverride
} from '@/features/admin/api/service';
import { z } from 'zod';

const payoutSchema = z.object({
  partnerId: z.string(),
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM format')
});

const quotaOverrideSchema = z.object({
  partnerId: z.string(),
  maxReferralsOverride: z.number().int().nonnegative().nullable()
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
  const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') ?? '25')));
  const search = searchParams.get('search') ?? undefined;

  try {
    const result = await getPartnersPaginated({ page, pageSize }, search);
    return NextResponse.json(result);
  } catch (err) {
    logger.error('[ADMIN_PARTNERS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch partners' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();

  // Check if this is a payout approval
  if (body.action === 'approve_payout') {
    const parsed = payoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    try {
      await approvePartnerPayout(session.user.id, parsed.data.partnerId, parsed.data.month);
      return NextResponse.json({
        success: true,
        message: 'Payout approved and commissions marked as PAID'
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to approve payout';
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  // Check if this is a quota override update
  if (body.action === 'update_quota_override') {
    const parsed = quotaOverrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    try {
      const partner = await updatePartnerReferralOverride(
        session.user.id,
        parsed.data.partnerId,
        parsed.data.maxReferralsOverride
      );
      return NextResponse.json({ success: true, partner });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update quota override';
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
