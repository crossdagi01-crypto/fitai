import { prisma } from '@/lib/prisma';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default async function Stats() {
  // Get goal distribution from ALL user profiles
  const profiles = await prisma.userProfile.findMany({
    select: { goal: true }
  });

  // Calculate goal counts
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

  // Also get role distribution for secondary insight
  const roleCounts = await prisma.user.groupBy({
    by: ['role'],
    where: { deletedAt: null },
    _count: { id: true }
  });

  const totalUsers = roleCounts.reduce((sum, r) => sum + r._count.id, 0);

  // Map database enum values to display goals
  const data = [
    { goal: 'Muscle Gain', count: goalCounts.MUSCLE_GAIN, fill: 'var(--color-muscle_gain)' },
    { goal: 'Weight Loss', count: goalCounts.WEIGHT_LOSS, fill: 'var(--color-weight_loss)' },
    { goal: 'Healthy / Fit', count: goalCounts.HEALTHY, fill: 'var(--color-healthy)' },
    { goal: 'Weight Gain', count: goalCounts.WEIGHT_GAIN, fill: 'var(--color-weight_gain)' }
  ];

  return <PieGraph data={data} totalUsers={totalUsers} />;
}
