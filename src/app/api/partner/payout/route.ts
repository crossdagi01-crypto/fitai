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

    // Atomically claim pending commissions within a transaction to prevent
    // double-spend race conditions when two payout requests arrive simultaneously.
    const payout = await prisma.$transaction(async (tx) => {
      // 1. Snapshot pending commissions ordered oldest-first
      const pendingCommissions = await tx.commission.findMany({
        where: { partnerId: partner.id, status: CommissionStatus.PENDING },
        orderBy: { createdAt: 'asc' }
      });

      const totalPending = pendingCommissions.reduce((sum, c) => sum + c.amount, 0);

      if (amount > totalPending) {
        throw new Error(
          `Requested amount (${amount}) exceeds pending commission (${totalPending})`
        );
      }

      // 2. Select commissions to cover the payout amount (oldest first)
      let remaining = amount;
      const claimedIds: string[] = [];

      for (const commission of pendingCommissions) {
        if (remaining <= 0) break;
        remaining -= commission.amount;
        claimedIds.push(commission.id);
      }

      // 3. Mark claimed commissions as RESERVED so concurrent requests can't reuse them
      const claimed = await tx.commission.updateMany({
        where: { id: { in: claimedIds }, status: CommissionStatus.PENDING },
        data: { status: CommissionStatus.RESERVED }
      });

      // If another request claimed some of these commissions first, we won't have enough
      if (claimed.count < claimedIds.length) {
        // Partial claim — another concurrent request got here first
        throw new Error(
          'Some commissions were claimed by a concurrent payout request. Please retry.'
        );
      }

      // 4. Create the Chapa transfer
      const transfer = await createChapaTransfer(
        partner.id,
        amount,
        currency as 'ETB' | 'USD' | 'KES'
      );

      // 5. Record payout in DB
      const payoutRecord = await tx.chapaTransfer.create({
        data: {
          partnerId: partner.id,
          amount,
          currency: currency as 'ETB' | 'USD' | 'KES',
          status: 'pending',
          chapaTransferId: transfer.data?.reference
        }
      });

      return { transfer, payoutRecord };
    });

    return Response.json({
      status: 'success',
      message: 'Payout request submitted',
      transfer: payout.transfer,
      payoutId: payout.payoutRecord.id
    });
  } catch (error) {
    logger.error('[API] Partner payout error:', error);
    const message = error instanceof Error ? error.message : 'Payout request failed';
    return Response.json({ error: message }, { status: 500 });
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
