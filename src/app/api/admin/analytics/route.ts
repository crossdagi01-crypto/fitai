import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET /api/admin/analytics?type=overview|retention|revenue|partners
// type=retention now uses real PostgreSQL cohort queries (Gap #31)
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

    // ── Overview ──────────────────────────────────────────────────────────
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
          where: {
            eventType: { in: ['invoice_paid', 'subscription_created'] },
            createdAt: { gte: since }
          },
          _sum: { amount: true }
        }),
        prisma.subscriptionEvent.groupBy({
          by: ['month'],
          where: { eventType: { in: ['invoice_paid', 'subscription_created'] } },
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

    // ── Real Cohort Retention + LTV (Gap #31) ──────────────────────────────
    if (type === 'retention') {
      const rows = await prisma.$queryRaw<
        Array<{
          cohort_month: string;
          cohort_size: bigint;
          retained_day1: bigint;
          retained_day7: bigint;
          retained_day30: bigint;
          day1_rate: number;
          day7_rate: number;
          day30_rate: number;
          avg_ltv_usd: number;
        }>
      >`
        WITH cohorts AS (
          SELECT
            TO_CHAR(u."createdAt", 'YYYY-MM') AS cohort_month,
            u.id                              AS user_id,
            u."createdAt"                     AS registered_at
          FROM "User" u
          WHERE u."deletedAt" IS NULL AND u.role = 'CLIENT'
        ),
        activity AS (
          SELECT ts."userId", ts."completedAt"
          FROM "TrainingSession" ts
          WHERE ts."completedAt" IS NOT NULL
        ),
        cohort_retention AS (
          SELECT
            c.cohort_month,
            COUNT(DISTINCT c.user_id) AS cohort_size,
            COUNT(DISTINCT CASE WHEN a."completedAt" BETWEEN c.registered_at
              AND c.registered_at + INTERVAL '1 day'  THEN c.user_id END) AS retained_day1,
            COUNT(DISTINCT CASE WHEN a."completedAt" BETWEEN c.registered_at
              AND c.registered_at + INTERVAL '7 days' THEN c.user_id END) AS retained_day7,
            COUNT(DISTINCT CASE WHEN a."completedAt" BETWEEN c.registered_at
              AND c.registered_at + INTERVAL '30 days' THEN c.user_id END) AS retained_day30
          FROM cohorts c
          LEFT JOIN activity a ON a."userId" = c.user_id
          GROUP BY c.cohort_month
        ),
        cohort_ltv AS (
          SELECT
            TO_CHAR(u."createdAt", 'YYYY-MM') AS cohort_month,
            COALESCE(SUM(se.amount) / NULLIF(COUNT(DISTINCT u.id), 0), 0) AS avg_ltv_usd
          FROM "User" u
          LEFT JOIN "SubscriptionEvent" se
            ON se."userId" = u.id AND se."eventType" IN ('invoice_paid', 'subscription_created')
          WHERE u."deletedAt" IS NULL AND u.role = 'CLIENT'
          GROUP BY TO_CHAR(u."createdAt", 'YYYY-MM')
        )
        SELECT
          cr.cohort_month,
          cr.cohort_size,
          cr.retained_day1,
          cr.retained_day7,
          cr.retained_day30,
          ROUND(CASE WHEN cr.cohort_size > 0
            THEN cr.retained_day1  * 100.0 / cr.cohort_size ELSE 0 END, 1) AS day1_rate,
          ROUND(CASE WHEN cr.cohort_size > 0
            THEN cr.retained_day7  * 100.0 / cr.cohort_size ELSE 0 END, 1) AS day7_rate,
          ROUND(CASE WHEN cr.cohort_size > 0
            THEN cr.retained_day30 * 100.0 / cr.cohort_size ELSE 0 END, 1) AS day30_rate,
          ROUND(CAST(cl.avg_ltv_usd AS NUMERIC), 2) AS avg_ltv_usd
        FROM cohort_retention cr
        JOIN cohort_ltv cl ON cl.cohort_month = cr.cohort_month
        ORDER BY cr.cohort_month DESC
        LIMIT 12
      `;

      return NextResponse.json({
        cohorts: rows.map((r) => ({
          month: r.cohort_month,
          cohortSize: Number(r.cohort_size),
          retained: {
            day1: Number(r.retained_day1),
            day7: Number(r.retained_day7),
            day30: Number(r.retained_day30)
          },
          retentionRates: {
            day1: Number(r.day1_rate),
            day7: Number(r.day7_rate),
            day30: Number(r.day30_rate)
          },
          avgLtvUsd: Number(r.avg_ltv_usd)
        }))
      });
    }

    // ── Revenue breakdown ─────────────────────────────────────────────────
    if (type === 'revenue') {
      const revenueByMonth = await prisma.subscriptionEvent.groupBy({
        by: ['month', 'provider'],
        where: { eventType: { in: ['invoice_paid', 'subscription_created'] } },
        _sum: { amount: true },
        _count: { id: true },
        orderBy: { month: 'desc' },
        take: 12
      });

      const revenueByPlan = await prisma.subscriptionEvent.groupBy({
        by: ['month'],
        where: {
          eventType: { in: ['invoice_paid', 'subscription_created'] },
          createdAt: { gte: since }
        },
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

    // ── Partners breakdown ────────────────────────────────────────────────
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
