import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default async function Stats() {
  // Get goal distribution from ALL user profiles
  const profiles = await dbSafe(
    () => prisma.userProfile.findMany({ select: { goal: true } }),
    [],
    'pie_stats/profiles'
  );

  const goalCounts = {
    MUSCLE_GAIN: 0,
    WEIGHT_LOSS: 0,
    HEALTHY: 0,
    WEIGHT_GAIN: 0
  };

  profiles.forEach((p) => {
    if (p.goal && p.goal in goalCounts) {
      goalCounts[p.goal as keyof typeof goalCounts]++;
    }
  });

  const roleCounts = await dbSafe(
    () =>
      prisma.user.groupBy({
        by: ['role'],
        where: { deletedAt: null },
        _count: { id: true }
      }),
    [],
    'pie_stats/roleCounts'
  );

  const totalUsers = roleCounts.reduce((sum, r) => sum + r._count.id, 0);

  const data = [
    { goal: 'Muscle Gain', count: goalCounts.MUSCLE_GAIN, fill: 'var(--color-muscle_gain)' },
    { goal: 'Weight Loss', count: goalCounts.WEIGHT_LOSS, fill: 'var(--color-weight_loss)' },
    { goal: 'Healthy / Fit', count: goalCounts.HEALTHY, fill: 'var(--color-healthy)' },
    { goal: 'Weight Gain', count: goalCounts.WEIGHT_GAIN, fill: 'var(--color-weight_gain)' }
  ];

  return <PieGraph data={data} totalUsers={totalUsers} />;
}
