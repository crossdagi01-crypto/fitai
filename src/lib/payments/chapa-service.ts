/**
 * Chapa Payment Finalization Service
 *
 * Single source of truth for processing a verified Chapa transaction.
 * Called by both:
 *  - POST /api/billing/chapa-webhook  (Chapa server-push)
 *  - GET  /api/billing/chapa-verify   (Client-side manual verify)
 *
 * Guarantees:
 *  - Idempotent via ProcessedWebhookEvent unique constraint
 *  - Concurrency-safe via FOR UPDATE row lock
 *  - Cryptographically signed ledger entries
 *  - Commission + payout records created atomically
 */

import { prisma } from '@/lib/prisma';
import { PLAN_PRICING, USD_TO_ETB_FX_RATE, type SubscriptionPlanKey } from '@/lib/pricing';
import { signExternalId } from '@/lib/security';
import { logger } from '@/lib/logger';

export type FinalizeResult =
  | { status: 'already_processed' }
  | { status: 'success'; action: 'deposit' | 'subscription'; userId: string }
  | { status: 'error'; reason: string };

interface ChapaTransactionMeta {
  userId?: string;
  plan?: string;
  referralId?: string;
  type?: string;
}

interface VerifiedTransaction {
  amount: number;
  currency: string;
  meta?: ChapaTransactionMeta;
}

/**
 * Finalize a verified Chapa transaction.
 *
 * @param txRef    The unique Chapa transaction reference
 * @param verified The verified transaction payload from Chapa API
 * @param source   'webhook' | 'verify' — for logging purposes only
 */
export async function finalizeVerifiedChapaTransaction(
  txRef: string,
  verified: VerifiedTransaction,
  source: 'webhook' | 'verify' = 'webhook'
): Promise<FinalizeResult> {
  const tag = `[CHAPA_${source.toUpperCase()}]`;

  // ── Idempotency Check ──────────────────────────────────────
  const alreadyProcessed = await prisma.processedWebhookEvent.findUnique({
    where: { id: txRef }
  });
  if (alreadyProcessed) {
    logger.info(`${tag} Transaction already processed`, { txRef });
    return { status: 'already_processed' };
  }

  const { amount, currency, meta } = verified;
  const userId = meta?.userId;
  const plan = meta?.plan as SubscriptionPlanKey | undefined;
  const referralId = meta?.referralId;
  const isDeposit = meta?.type === 'deposit';

  if (!userId || (!isDeposit && !plan)) {
    logger.warn(`${tag} Invalid transaction metadata`, { txRef, meta });
    return { status: 'error', reason: 'Invalid transaction metadata' };
  }

  const currentMonth = new Date().toISOString().substring(0, 7); // e.g. '2026-05'

  await prisma.$transaction(async (tx) => {
    // Concurrency Lock: Prevent race-condition balance updates
    await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;

    // Create idempotency key
    await tx.processedWebhookEvent.create({
      data: { id: txRef, provider: 'chapa' }
    });

    if (isDeposit) {
      // ── Deposit Flow ──────────────────────────────────────
      await tx.subscriptionEvent.create({
        data: {
          userId,
          referralId: null,
          provider: 'chapa',
          eventType: 'deposit_paid',
          amount,
          amountCents: Math.round(amount * 100),
          currency: currency || 'ETB',
          externalId: signExternalId(userId, 'deposit_paid', amount, currency || 'ETB', txRef),
          month: currentMonth
        }
      });

      await tx.user.update({
        where: { id: userId },
        data: { walletBalance: { increment: amount } }
      });

      logger.info(`${tag} Deposit credited`, { userId, amount, currency: currency || 'ETB' });
    } else {
      // ── Subscription Flow ─────────────────────────────────
      const planConfig = PLAN_PRICING[plan!];
      const usdPaidAmount = currency === 'ETB' ? amount / USD_TO_ETB_FX_RATE : planConfig.usdPrice;
      const roundedUsdAmount = Math.round(usdPaidAmount * 100) / 100;

      await tx.subscriptionEvent.create({
        data: {
          userId,
          referralId: referralId || null,
          provider: 'chapa',
          eventType: 'invoice_paid',
          amount,
          amountCents: Math.round(amount * 100),
          currency: currency || 'ETB',
          externalId: signExternalId(userId, 'invoice_paid', amount, currency || 'ETB', txRef),
          month: currentMonth
        }
      });

      await tx.user.update({
        where: { id: userId },
        data: { plan: plan! }
      });

      logger.info(`${tag} Plan upgraded`, { userId, plan });

      // ── Referral & Commission ─────────────────────────────
      if (referralId) {
        const referral = await tx.referral.findUnique({
          where: { id: referralId },
          include: { partner: true }
        });

        if (referral) {
          const partner = referral.partner;
          const commissionRate = partner.commissionRate || 0.15;
          const roundedCommissionAmount = Math.round(roundedUsdAmount * commissionRate * 100) / 100;
          const hasSplitPayout = !!partner.chapaSubaccountId;
          const isPreviouslyPending = referral.status === 'PENDING';

          await tx.referral.update({
            where: { id: referralId },
            data: {
              status: 'ACTIVE',
              lastActiveAt: new Date(),
              ltv: { increment: roundedUsdAmount }
            }
          });

          await tx.commission.create({
            data: {
              partnerId: partner.id,
              referralId: referral.id,
              amount: roundedCommissionAmount,
              amountCents: Math.round(roundedCommissionAmount * 100),
              month: currentMonth,
              status: hasSplitPayout ? 'PAID' : 'PENDING',
              paidAt: hasSplitPayout ? new Date() : null,
              clientAmount: roundedUsdAmount,
              fxRate: USD_TO_ETB_FX_RATE,
              subscriptionEventId: txRef
            }
          });

          await tx.partner.update({
            where: { id: partner.id },
            data: {
              totalEarned: { increment: roundedCommissionAmount },
              ...(isPreviouslyPending ? { totalReferrals: { increment: 1 } } : {})
            }
          });

          if (hasSplitPayout) {
            await tx.partnerPayout.create({
              data: {
                partnerId: partner.id,
                amount: roundedCommissionAmount,
                amountCents: Math.round(roundedCommissionAmount * 100),
                month: currentMonth,
                status: 'PAID',
                provider: 'chapa',
                transferId: txRef,
                processedAt: new Date(),
                notes: `Split payout via Chapa subaccount ${partner.chapaSubaccountId}`
              }
            });
          }

          logger.info(`${tag} Commission processed`, {
            partnerId: partner.id,
            commission: roundedCommissionAmount,
            splitPayout: hasSplitPayout
          });
        }
      }
    }
  });

  return {
    status: 'success',
    action: isDeposit ? 'deposit' : 'subscription',
    userId: userId!
  };
}
