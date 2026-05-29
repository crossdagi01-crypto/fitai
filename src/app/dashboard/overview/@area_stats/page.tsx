import { prisma } from '@/lib/prisma';
import { AreaGraph } from '@/features/overview/components/area-graph';
import {
  aggregateTimeframeData,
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
    <AreaGraph
      data={chartData}
      title='Monthly Signup Volume'
      subTitle={subTitle}
      timeframeLabel={timeframeLabel}
    />
  );
}
