import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/analytics - comprehensive analytics
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') ?? 'overview';
    const days = parseInt(searchParams.get('days') ?? '30');

    const since = new Date();
    since.setDate(since.getDate() - days);

    if (type === 'overview') {
      const [
        totalUsers,
        newUsers,
        activeUsers,
        totalRevenue,
        mrrData,
        planDistribution,
        totalPartners,
        totalReferrals
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { createdAt: { gte: since } } }),
        prisma.user.count({
          where: {
            trainingSessions: { some: { completedAt: { gte: since } } }
          }
        }),
        prisma.subscriptionEvent.aggregate({
          where: { eventType: 'invoice_paid', createdAt: { gte: since } },
          _sum: { amount: true }
        }),
        prisma.subscriptionEvent.groupBy({
          by: ['month'],
          where: { eventType: 'invoice_paid' },
          _sum: { amount: true },
          orderBy: { month: 'desc' },
          take: 6
        }),
        prisma.user.groupBy({
          by: ['plan'],
          _count: { id: true }
        }),
        prisma.partner.count(),
        prisma.referral.count()
      ]);

      return NextResponse.json({
        overview: {
          totalUsers,
          newUsers,
          activeUsers,
          totalRevenue: totalRevenue._sum.amount ?? 0,
          totalPartners,
          totalReferrals
        },
        mrr: mrrData.map((m) => ({
          month: m.month,
          revenue: m._sum.amount ?? 0
        })),
        planDistribution: planDistribution.map((p) => ({
          plan: p.plan,
          count: p._count.id
        }))
      });
    }

    if (type === 'retention') {
      // Cohort retention: users who signed up in each week and are still active
      const cohorts = [];
      for (let w = 0; w < 8; w++) {
        const cohortStart = new Date();
        cohortStart.setDate(cohortStart.getDate() - (w + 1) * 7);
        const cohortEnd = new Date(cohortStart);
        cohortEnd.setDate(cohortStart.getDate() + 7);

        const cohortUsers = await prisma.user.count({
          where: { createdAt: { gte: cohortStart, lt: cohortEnd } }
        });

        const retainedDay7 = await prisma.user.count({
          where: {
            createdAt: { gte: cohortStart, lt: cohortEnd },
            trainingSessions: {
              some: {
                completedAt: {
                  gte: new Date(cohortStart.getTime() + 7 * 24 * 60 * 60 * 1000)
                }
              }
            }
          }
        });

        cohorts.push({
          week: `Week -${w + 1}`,
          cohortSize: cohortUsers,
          day7Retention: cohortUsers > 0 ? Math.round((retainedDay7 / cohortUsers) * 100) : 0
        });
      }

      return NextResponse.json({ cohorts });
    }

    if (type === 'revenue') {
      const revenueByMonth = await prisma.subscriptionEvent.groupBy({
        by: ['month', 'provider'],
        where: { eventType: 'invoice_paid' },
        _sum: { amount: true },
        _count: { id: true },
        orderBy: { month: 'desc' },
        take: 12
      });

      const revenueByPlan = await prisma.subscriptionEvent.groupBy({
        by: ['month'],
        where: { eventType: 'invoice_paid', createdAt: { gte: since } },
        _sum: { amount: true },
        _count: { id: true }
      });

      return NextResponse.json({
        revenueByMonth: revenueByMonth.map((r) => ({
          month: r.month,
          provider: r.provider,
          revenue: r._sum.amount ?? 0,
          transactions: r._count.id
        })),
        totalThisPeriod: revenueByPlan.reduce((s, r) => s + (r._sum.amount ?? 0), 0),
        transactionsThisPeriod: revenueByPlan.reduce((s, r) => s + r._count.id, 0)
      });
    }

    if (type === 'partners') {
      const partners = await prisma.partner.findMany({
        include: {
          _count: { select: { referrals: true, commissions: true } },
          commissions: {
            where: { status: 'PENDING' },
            select: { amount: true }
          }
        },
        orderBy: { totalEarned: 'desc' },
        take: 20
      });

      const tierDistribution = await prisma.partner.groupBy({
        by: ['tier'],
        _count: { id: true },
        _sum: { totalEarned: true }
      });

      return NextResponse.json({
        topPartners: partners.map((p) => ({
          id: p.id,
          name: p.name,
          tier: p.tier,
          referrals: p._count.referrals,
          totalEarned: p.totalEarned,
          pendingPayout: p.commissions.reduce((s, c) => s + c.amount, 0)
        })),
        tierDistribution: tierDistribution.map((t) => ({
          tier: t.tier,
          count: t._count.id,
          totalEarned: t._sum.totalEarned ?? 0
        }))
      });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err) {
    logger.error('[ADMIN_ANALYTICS_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
