import { prisma } from '@/lib/prisma';
import { RecentSales } from '@/features/overview/components/recent-sales';

export default async function Sales() {
  // ─── Show REAL recent signups from User table ────────────────────
  // Fetch all recent users (all roles) sorted by creation date
  const recentUsers = await prisma.user.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      plan: true,
      createdAt: true
    }
  });

  // Also check for subscription events to show revenue alongside signups
  const subscriptionMap = new Map<string, number>();
  const subEvents = await prisma.subscriptionEvent.findMany({
    where: {
      userId: { in: recentUsers.map((u) => u.id) },
      eventType: { in: ['subscription_created', 'invoice_paid'] }
    },
    select: { userId: true, amount: true }
  });
  subEvents.forEach((e) => {
    subscriptionMap.set(e.userId, (subscriptionMap.get(e.userId) ?? 0) + e.amount);
  });

  const salesData = recentUsers.map((user) => {
    const revenue = subscriptionMap.get(user.id) ?? 0;
    const name = user.name ?? 'New User';
    const email = user.email ?? 'unknown@example.com';
    const initials = name
      ? name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      : email.slice(0, 2).toUpperCase();

    // Role badge text
    const roleBadge =
      user.role === 'ADMIN'
        ? 'Admin'
        : user.role === 'COACH'
          ? 'Coach'
          : user.role === 'PARTNER'
            ? 'Partner'
            : user.plan !== 'FREE'
              ? user.plan
              : 'Free';

    return {
      name,
      email,
      avatar: user.image ?? '',
      fallback: initials,
      amount: revenue > 0 ? `+$${revenue.toFixed(2)}` : roleBadge,
      role: user.role,
      plan: user.plan,
      createdAt: user.createdAt.toISOString()
    };
  });

  const totalUsers = await prisma.user.count({ where: { deletedAt: null } });

  return <RecentSales initialSales={salesData} totalSales={totalUsers} />;
}
