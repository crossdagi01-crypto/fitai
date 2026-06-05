/**
 * Partner Payout API Routes
 * POST /api/partner/payout  — request payout
 * GET  /api/partner/payout  — get payout history
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { createChapaTransfer, getTransferHistory } from '@/lib/chapa/client';
import { prisma } from '@/lib/prisma';
import { CommissionStatus } from '@prisma/client';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { amount, currency = 'ETB' } = await request.json();

    const partner = await prisma.partner.findUnique({ where: { userId: session.user.id } });
    if (!partner) return Response.json({ error: 'Not a partner' }, { status: 403 });

    if (!amount || amount <= 0) {
      return Response.json({ error: 'Invalid amount' }, { status: 400 });
    }

    const pendingCommission = await prisma.commission.aggregate({
      where: { partnerId: partner.id, status: CommissionStatus.PENDING },
      _sum: { amount: true }
    });

    const totalPending = pendingCommission._sum?.amount ?? 0;

    if (amount > totalPending) {
      return Response.json(
        { error: `Requested amount (${amount}) exceeds pending commission (${totalPending})` },
        { status: 400 }
      );
    }

    const transfer = await createChapaTransfer(
      partner.id,
      amount,
      currency as 'ETB' | 'USD' | 'KES'
    );

    return Response.json({ status: 'success', message: 'Payout request submitted', transfer });
  } catch (error) {
    logger.error('[API] Partner payout error:', error);
    return Response.json({ error: 'Payout request failed' }, { status: 500 });
  }
}

export async function GET(_request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const partner = await prisma.partner.findUnique({ where: { userId: session.user.id } });
    if (!partner) return Response.json({ error: 'Not a partner' }, { status: 403 });

    const history = await getTransferHistory(partner.id, 50);

    return Response.json({ status: 'success', transfers: history, total: history.length });
  } catch (error) {
    logger.error('[API] Get payout history error:', error);
    return Response.json({ error: 'Failed to fetch payout history' }, { status: 500 });
  }
}
