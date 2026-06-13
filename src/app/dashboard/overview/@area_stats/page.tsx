import { prisma } from '@/lib/prisma';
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

  // Fetch ALL users to show real signup volume
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      createdAt: { gte: startDate }
    },
    select: {
      plan: true,
      role: true,
      createdAt: true
    }
  });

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
