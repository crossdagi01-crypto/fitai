import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getChapa } from '@/lib/chapa/client';

export async function GET(req: NextRequest) {
  try {
    // 1. Role Check: verify session and strictly restrict to ADMIN role
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse query timeframe parameter
    const { searchParams } = new URL(req.url);
    const timeframe = searchParams.get('timeframe') || '30d';

    let startDate: Date | undefined = undefined;
    const now = new Date();

    if (timeframe === '24h') {
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (timeframe === '7d') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeframe === '30d') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // 3. Fetch current system plan stats (global metrics)
    const [freeCount, essentialCount, proCount, eliteCount] = await Promise.all([
      prisma.user.count({ where: { role: 'CLIENT', plan: 'FREE' } }),
      prisma.user.count({ where: { role: 'CLIENT', plan: 'ESSENTIAL' } }),
      prisma.user.count({ where: { role: 'CLIENT', plan: 'PRO' } }),
      prisma.user.count({ where: { role: 'CLIENT', plan: 'ELITE' } })
    ]);

    const mrr = essentialCount * 500 + proCount * 1000 + eliteCount * 2000; // Plan pricing in ETB
    const arr = mrr * 12;

    // 4. Fetch local database commission aggregates within timeframe
    const commissionStats = await prisma.commission.aggregate({
      where: startDate ? { createdAt: { gte: startDate } } : {},
      _sum: { amount: true },
      _count: { id: true }
    });

    const paidCommissions = await prisma.commission.aggregate({
      where: {
        status: 'PAID',
        ...(startDate ? { createdAt: { gte: startDate } } : {})
      },
      _sum: { amount: true }
    });

    const pendingCommissions = await prisma.commission.aggregate({
      where: {
        status: 'PENDING',
        ...(startDate ? { createdAt: { gte: startDate } } : {})
      },
      _sum: { amount: true }
    });

    // 5. Fetch live Chapa balance from gateway
    const chapa = getChapa();
    let chapaBalance = { balance: 0.0, currency: 'ETB' };
    let liveChapaLogs: any = { data: { transactions: [] } };

    try {
      chapaBalance = await chapa.getBalance();
      liveChapaLogs = await chapa.getTransactions();
    } catch (apiErr) {
      logger.warn(
        '[FINANCIALS_ROUTE_WARNING] Live Chapa API fetch failed, using fallback metrics',
        { error: String(apiErr) }
      );
    }

    // 6. Fetch database local ledger logs for Chapa within timeframe
    const chapaTransactions = await prisma.chapaPayment.findMany({
      where: startDate ? { createdAt: { gte: startDate } } : {},
      orderBy: { createdAt: 'desc' },
      take: 40
    });

    // Resolve user profile info for local database transaction rows
    const userIds = Array.from(new Set(chapaTransactions.map((tx) => tx.userId)));
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true }
    });

    const subEvents = await prisma.subscriptionEvent.findMany({
      where: {
        userId: { in: userIds },
        provider: 'chapa'
      }
    });

    const userMap = new Map(users.map((u) => [u.id, u]));
    const transactionsWithUser = chapaTransactions.map((tx) => {
      const matchingEvent = subEvents.find(
        (e) => e.externalId === tx.tx_ref || e.externalId.startsWith(`${tx.tx_ref}.`)
      );

      return {
        id: tx.id,
        userId: tx.userId,
        provider: 'chapa',
        eventType: tx.paymentType || 'subscription',
        amount: tx.amount,
        currency: tx.currency,
        externalId: matchingEvent ? matchingEvent.externalId : tx.tx_ref,
        createdAt: tx.createdAt,
        user: userMap.get(tx.userId) || { name: 'Unknown User', email: tx.userId }
      };
    });

    // 7. Consolidate and return complete financial data payload
    return NextResponse.json({
      success: true,
      timeframe,
      metrics: {
        mrr,
        arr,
        totalCommissions: commissionStats._sum.amount ?? 0,
        commissionCount: commissionStats._count.id,
        paidCommissions: paidCommissions._sum.amount ?? 0,
        pendingCommissions: pendingCommissions._sum.amount ?? 0,
        planCounts: {
          FREE: freeCount,
          ESSENTIAL: essentialCount,
          PRO: proCount,
          ELITE: eliteCount
        }
      },
      chapa: {
        balance: chapaBalance.balance,
        currency: chapaBalance.currency,
        liveGatewayLogs: liveChapaLogs?.data?.transactions || []
      },
      dbLedgerLogs: transactionsWithUser
    });
  } catch (err) {
    logger.error('[API_FINANCIALS_AGGREGATION_ERROR]', err);
    return NextResponse.json(
      { error: 'Failed to aggregate financial statistics' },
      { status: 500 }
    );
  }
}
