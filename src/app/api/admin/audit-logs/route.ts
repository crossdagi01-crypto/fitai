/**
 * GET /api/admin/audit-logs  — paginated audit trail
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getAuditLogs } from '@/features/admin/api/service';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
  const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') ?? '50')));

  const filters = {
    adminUserId: searchParams.get('adminUserId') ?? undefined,
    action: searchParams.get('action') ?? undefined,
    targetType: searchParams.get('targetType') ?? undefined,
    timeframe: searchParams.get('timeframe') ?? undefined
  };

  try {
    const result = await getAuditLogs({ page, pageSize }, filters);
    return NextResponse.json(result);
  } catch (err) {
    logger.error('[ADMIN_AUDIT_LOGS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch audit logs' }, { status: 500 });
  }
}
