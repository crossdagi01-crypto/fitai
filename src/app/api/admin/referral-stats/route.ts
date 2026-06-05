import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { getReferralProgramStats, getPartnersQuotaStatus } from '@/features/admin/api/service';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const stats = await getReferralProgramStats();
    const quotaStatus = await getPartnersQuotaStatus();
    return NextResponse.json({ stats, quotaStatus });
  } catch (err) {
    logger.error('[GET_REFERRAL_STATS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch referral stats' }, { status: 500 });
  }
}
