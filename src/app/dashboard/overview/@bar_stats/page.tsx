import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { BarGraph } from '@/features/overview/components/bar-graph';
import {
  aggregateSignupData,
  getStartDateForTimeframe
} from '@/features/overview/utils/timeframe-aggregator';

export default async function BarStats({
  searchParams
}: {
  searchParams: Promise<{ timeframe?: string }>;
}) {
  const resolvedParams = await searchParams;
  const timeframe = resolvedParams?.timeframe || '6m';
  const startDate = getStartDateForTimeframe(timeframe);

  const users = await dbSafe(
    () =>
      prisma.user.findMany({
        where: { deletedAt: null, createdAt: { gte: startDate } },
        select: { plan: true, role: true, createdAt: true }
      }),
    [],
    'bar_stats/users'
  );

  const { chartData, subTitle, timeframeLabel } = aggregateSignupData(timeframe, users);

  return (
    <BarGraph
      data={chartData}
      title='All Signups'
      subTitle={subTitle}
      timeframeLabel={timeframeLabel}
    />
  );
}
