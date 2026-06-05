import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getPartnerDashboard } from '@/features/partner/api/service';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'PARTNER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const dashboardData = await getPartnerDashboard(session.user.id);
    return NextResponse.json(dashboardData);
  } catch (err: any) {
    logger.error('[PARTNER_DASHBOARD_GET_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to retrieve partner dashboard data' },
      { status: 500 }
    );
  }
}
