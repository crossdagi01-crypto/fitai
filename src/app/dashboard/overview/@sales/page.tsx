import { prisma } from '@/lib/prisma';
import { RecentSales } from '@/features/overview/components/recent-sales';

export default async function Sales() {
  const recentUsers = await prisma.user.findMany({
    where: { role: 'CLIENT' },
    orderBy: { createdAt: 'desc' },
    take: 5
  });
  const totalClients = await prisma.user.count({
    where: { role: 'CLIENT' }
  });

  const salesData = recentUsers.map((user) => {
    let amount = '+$0.00';
    if (user.plan === 'ESSENTIAL') amount = '+$14.00';
    if (user.plan === 'PRO') amount = '+$29.00';
    if (user.plan === 'ELITE') amount = '+$59.00';

    const initials = user.name
      ? user.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      : user.email.slice(0, 2).toUpperCase();

    return {
      name: user.name ?? 'New User',
      email: user.email,
      avatar: user.image ?? '',
      fallback: initials,
      amount
    };
  });

  return <RecentSales initialSales={salesData} totalSales={totalClients} />;
}
