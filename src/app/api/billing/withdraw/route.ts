import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { reconcileUserWallet, signExternalId } from '@/lib/security';

const WithdrawalSchema = z.object({
  amount: z
    .number()
    .min(1, 'Minimum withdrawal is 1 ETB')
    .max(100000, 'Maximum withdrawal is 100,000 ETB'),
  bankCode: z.string().min(1, 'Bank is required'),
  accountNumber: z.string().min(1, 'Account number is required'),
  accountName: z.string().min(1, 'Account name is required')
});

export async function POST(req: NextRequest) {
  let userId: string | undefined = undefined;
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    userId = session.user.id;

    let isPartner = session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
    if (!isPartner) {
      const partner = await prisma.partner.findUnique({
        where: { userId: session.user.id }
      });
      if (partner) {
        isPartner = true;
      }
    }

    if (!isPartner) {
      return NextResponse.json(
        { error: 'Forbidden: Withdrawals are restricted to partners and admins' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { amount, bankCode, accountNumber, accountName } = WithdrawalSchema.parse(body);

    const txRef = `wd-${crypto.randomUUID().replace(/-/g, '')}`.substring(0, 35);
    const currentMonth = new Date().toISOString().substring(0, 7); // e.g. '2026-05'

    const result = await prisma.$transaction(async (tx) => {
      // 1. Concurrency Lock: Lock the user balance row immediately to prevent concurrent race conditions
      await tx.$executeRaw`SELECT * FROM "User" WHERE id = ${session.user.id} FOR UPDATE`;

      // 2. Pre-Reconciliation Check: Reconcile balance dynamically inside the write lock *before* permitting withdrawal!
      const reconciliation = await reconcileUserWallet(session.user.id);
      if (!reconciliation.success) {
        throw new Error('RECONCILIATION_FAIL');
      }

      // 3. Fetch user balance (now safely locked and audited)
      const user = await tx.user.findUnique({
        where: { id: session.user.id },
        select: { walletBalance: true, walletBalanceCents: true }
      });

      if (!user) {
        throw new Error('User not found');
      }

      if (user.walletBalance < amount) {
        throw new Error('Insufficient wallet balance');
      }

      // 4. Deduct amount from user balance
      const updatedUser = await tx.user.update({
        where: { id: session.user.id },
        data: {
          walletBalance: { decrement: amount },
          walletBalanceCents: { decrement: Math.round(amount * 100) }
        }
      });

      // 5. Create Cryptographically Signed SubscriptionEvent record for the withdrawal ledger
      const subEvent = await tx.subscriptionEvent.create({
        data: {
          userId: session.user.id,
          provider: 'chapa',
          eventType: 'withdrawal_paid',
          amount: amount,
          amountCents: Math.round(amount * 100),
          currency: 'ETB',
          externalId: signExternalId(session.user.id, 'withdrawal_paid', amount, 'ETB', txRef),
          month: currentMonth
        }
      });

      return { updatedUser, subEvent };
    });

    // 6. Initiate transfer via Chapa API
    const chapa = getChapa();
    try {
      const transferResponse = await chapa.initiateTransfer({
        amount: amount,
        currency: 'ETB',
        account_name: accountName,
        bank_code: Number(bankCode),
        account_number: accountNumber,
        reference: txRef
      });

      logger.info(
        `[WITHDRAWAL_SUCCESS] Transferred ${amount} ETB to ${accountName} (Bank: ${bankCode}). Ref: ${txRef}`
      );
      return NextResponse.json({ success: true, balance: result.updatedUser.walletBalance });
    } catch (chapaErr) {
      logger.error(
        '[CHAPA_TRANSFER_API_ERROR] Chapa transfer execution failed. Deductions will remain logged.',
        chapaErr
      );

      // In case Chapa transfer execution completely fails (e.g. invalid bank account or Chapa error),
      // we mark the SubscriptionEvent as 'withdrawal_failed' in the DB so user knows it failed.
      await prisma.subscriptionEvent.update({
        where: { id: result.subEvent.id },
        data: { eventType: 'withdrawal_failed' }
      });

      // Refund the user's balance
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          walletBalance: { increment: amount },
          walletBalanceCents: { increment: Math.round(amount * 100) }
        }
      });

      return NextResponse.json(
        {
          error:
            chapaErr instanceof Error ? chapaErr.message : 'Chapa transfer failed. Funds refunded.'
        },
        { status: 400 }
      );
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'RECONCILIATION_FAIL') {
      logger.error(
        `[ANTI_FRAUD_ALERT] User ${userId} attempted a withdrawal but failed reconciliation audit!`
      );
      return NextResponse.json(
        { error: 'Security Lockout: Your balance fails auditing checks. Operations suspended.' },
        { status: 403 }
      );
    }
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    const errMsg = err instanceof Error ? err.message : 'Failed to process withdrawal';
    logger.error('[WITHDRAWAL_ERROR]', err);
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
