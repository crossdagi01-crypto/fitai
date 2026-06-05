/**
 * GET /api/admin/users
 * Paginated, searchable, filterable client list.
 * Admin only.
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getAllClientsPaginated } from '@/features/admin/api/service';
import type { AdminClientFilters } from '@/features/admin/api/types';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));
  const pageSize = Math.min(100, Math.max(10, Number(searchParams.get('pageSize') ?? '25')));

  const filters: AdminClientFilters = {
    search: searchParams.get('search') ?? undefined,
    plan: (searchParams.get('plan') as AdminClientFilters['plan']) ?? undefined,
    goal: searchParams.get('goal') ?? undefined,
    onboardingComplete: searchParams.has('onboardingComplete')
      ? searchParams.get('onboardingComplete') === 'true'
      : undefined
  };

  try {
    const result = await getAllClientsPaginated({ page, pageSize }, filters);
    return NextResponse.json(result);
  } catch (err) {
    logger.error('[ADMIN_USERS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
  }
}
