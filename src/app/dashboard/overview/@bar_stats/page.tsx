import { prisma } from '@/lib/prisma';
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

  // Fetch ALL users (not just CLIENTs) to show real signup data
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
    <BarGraph
      data={chartData}
      title='All Signups'
      subTitle={subTitle}
      timeframeLabel={timeframeLabel}
    />
  );
}
