import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { RecentSales } from '@/features/overview/components/recent-sales';

export default async function Sales() {
  // ─── Show REAL recent signups from User table ────────────────────
  const recentUsers = await dbSafe(
    () =>
      prisma.user.findMany({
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
      }),
    [],
    'sales/recentUsers'
  );

  // Also check for subscription events to show revenue alongside signups
  const subscriptionMap = new Map<string, number>();
  if (recentUsers.length > 0) {
    const subEvents = await dbSafe(
      () =>
        prisma.subscriptionEvent.findMany({
          where: {
            userId: { in: recentUsers.map((u) => u.id) },
            eventType: { in: ['subscription_created', 'invoice_paid'] }
          },
          select: { userId: true, amount: true }
        }),
      [],
      'sales/subEvents'
    );
    subEvents.forEach((e) => {
      subscriptionMap.set(e.userId, (subscriptionMap.get(e.userId) ?? 0) + e.amount);
    });
  }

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

  const totalUsers = await dbSafe(
    () => prisma.user.count({ where: { deletedAt: null } }),
    0,
    'sales/totalUsers'
  );

  return <RecentSales initialSales={salesData} totalSales={totalUsers} />;
}
