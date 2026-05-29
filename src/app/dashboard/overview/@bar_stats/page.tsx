import { prisma } from '@/lib/prisma';
import { BarGraph } from '@/features/overview/components/bar-graph';
import {
  aggregateTimeframeData,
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

  const users = await prisma.user.findMany({
    where: {
      role: 'CLIENT',
      createdAt: { gte: startDate }
    },
    select: {
      plan: true,
      createdAt: true
    }
  });

  const { chartData, subTitle, timeframeLabel } = aggregateTimeframeData(timeframe, users);

  return (
    <BarGraph
      data={chartData}
      title='Client Signups'
      subTitle={subTitle}
      timeframeLabel={timeframeLabel}
    />
  );
}
