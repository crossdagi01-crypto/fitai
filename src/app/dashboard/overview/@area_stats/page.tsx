import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { AreaGraph } from '@/features/overview/components/area-graph';
import {
  aggregateSignupData,
  getStartDateForTimeframe
} from '@/features/overview/utils/timeframe-aggregator';

export default async function AreaStats({
  searchParams
}: {
  searchParams: Promise<{ timeframe?: string }>;
}) {
  const resolvedParams = await searchParams;
  const timeframe = resolvedParams?.timeframe || '1y';
  const startDate = getStartDateForTimeframe(timeframe);

  const users = await dbSafe(
    () =>
      prisma.user.findMany({
        where: { deletedAt: null, createdAt: { gte: startDate } },
        select: { plan: true, role: true, createdAt: true }
      }),
    [],
    'area_stats/users'
  );

  const { chartData, subTitle, timeframeLabel } = aggregateSignupData(timeframe, users);

  return (
    <AreaGraph
      data={chartData}
      title='Monthly Signup Volume'
      subTitle={subTitle}
      timeframeLabel={timeframeLabel}
    />
  );
}
