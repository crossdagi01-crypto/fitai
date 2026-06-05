/**
 * GET  /api/admin/ai-usage  — aggregated cost + usage analytics
 * GET  /api/admin/ai-usage?series=true  — time-series data for charts
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getAiUsageSummary, getAiUsageTimeSeries } from '@/features/admin/api/service';
import type { AiUsageFilters } from '@/features/admin/api/types';
import type { AiProvider, AiTaskType } from '@prisma/client';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const isSeries = searchParams.get('series') === 'true';
  const days = Math.min(365, Math.max(7, Number(searchParams.get('days') ?? '30')));

  const filters: AiUsageFilters = {
    provider: (searchParams.get('provider') as AiProvider) ?? undefined,
    taskType: (searchParams.get('taskType') as AiTaskType) ?? undefined,
    userId: searchParams.get('userId') ?? undefined,
    startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
    endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined
  };

  try {
    if (isSeries) {
      const series = await getAiUsageTimeSeries(days, filters);
      return NextResponse.json(series);
    }
    const summary = await getAiUsageSummary(filters);
    return NextResponse.json(summary);
  } catch (err) {
    logger.error('[ADMIN_AI_USAGE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch AI usage data' }, { status: 500 });
  }
}
