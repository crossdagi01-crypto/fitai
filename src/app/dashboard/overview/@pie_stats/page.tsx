import { prisma } from '@/lib/prisma';
import { PieGraph } from '@/features/overview/components/pie-graph';

export default async function Stats() {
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

  // Map database enum values to display goals
  const data = [
    { goal: 'Muscle Gain', count: goalCounts.MUSCLE_GAIN, fill: 'var(--color-muscle_gain)' },
    { goal: 'Weight Loss', count: goalCounts.WEIGHT_LOSS, fill: 'var(--color-weight_loss)' },
    { goal: 'Healthy / Fit', count: goalCounts.HEALTHY, fill: 'var(--color-healthy)' },
    { goal: 'Weight Gain', count: goalCounts.WEIGHT_GAIN, fill: 'var(--color-weight_gain)' }
  ];

  return <PieGraph data={data} />;
}
