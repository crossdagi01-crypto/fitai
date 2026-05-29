import { NextRequest, NextResponse } from 'next/server';
import { getChapa } from '@/lib/chapa/client';
import { prisma } from '@/lib/prisma';
import { PLAN_PRICING, USD_TO_ETB_FX_RATE, type SubscriptionPlanKey } from '@/lib/pricing';
import { signExternalId } from '@/lib/security';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const txRef = searchParams.get('tx_ref');

  if (!txRef) {
    return NextResponse.json({ error: 'Missing transaction reference' }, { status: 400 });
  }

  try {
    // 1. Idempotency Check: check if already processed
    const alreadyProcessed = await prisma.processedWebhookEvent.findUnique({
      where: { id: txRef }
    });

    if (alreadyProcessed) {
      console.log(`[CHAPA_VERIFY_ROUTE] Transaction already processed: ${txRef}`);
      return NextResponse.json({ success: true, message: 'Transaction already processed' });
    }

    // 2. Fetch and verify transaction details with Chapa API
    const chapa = getChapa();
    const verification = await chapa.verifyTransaction(txRef);
    if (verification.status !== 'success' || verification.data.status !== 'success') {
      return NextResponse.json({ error: 'Transaction not successful on Chapa' }, { status: 400 });
    }

    const { amount, currency, meta } = verification.data;
    const userId = meta?.userId;
    const plan = meta?.plan as SubscriptionPlanKey | undefined;
    const referralId = meta?.referralId;
    const isDeposit = meta?.type === 'deposit';

    if (!userId || (!isDeposit && !plan)) {
      return NextResponse.json({ error: 'Invalid transaction metadata' }, { status: 400 });
    }

    const currentMonth = new Date().toISOString().substring(0, 7); // e.g. '2026-05'

    await prisma.$transaction(async (tx) => {
      // Concurrency Lock: Lock the user balance row immediately to prevent race-condition balance updates
      await tx.$executeRaw`SELECT * FROM "User" WHERE id = ${userId} FOR UPDATE`;

      // Create processed event log (idempotency key)
      await tx.processedWebhookEvent.create({
        data: {
          id: txRef,
          provider: 'chapa'
        }
      });

      if (isDeposit) {
        // Create Cryptographically Signed Subscription Event for deposit
        await tx.subscriptionEvent.create({
          data: {
            userId,
            referralId: null,
            provider: 'chapa',
            eventType: 'deposit_paid',
            amount: amount,
            currency: currency || 'ETB',
            externalId: signExternalId(userId, 'deposit_paid', amount, currency || 'ETB', txRef),
            month: currentMonth
          }
        });

        // Credit user wallet balance
        await tx.user.update({
          where: { id: userId },
          data: {
            walletBalance: { increment: amount }
          }
        });

        console.log(
          `[CHAPA_VERIFY_ROUTE] Deposited ${amount} ETB to user ${userId} wallet balance`
        );
      } else {
        const planConfig = PLAN_PRICING[plan!];

        // Normalize client paid amount to USD for internal ledger consistency
        const usdPaidAmount =
          currency === 'ETB' ? amount / USD_TO_ETB_FX_RATE : planConfig.usdPrice;
        const roundedUsdAmount = Math.round(usdPaidAmount * 100) / 100;

        // Create Cryptographically Signed Subscription Event
        await tx.subscriptionEvent.create({
          data: {
            userId,
            referralId: referralId || null,
            provider: 'chapa',
            eventType: 'invoice_paid',
            amount: amount,
            currency: currency || 'ETB',
            externalId: signExternalId(userId, 'invoice_paid', amount, currency || 'ETB', txRef),
            month: currentMonth
          }
        });

        // Upgrade User Plan
        await tx.user.update({
          where: { id: userId },
          data: { plan: plan! }
        });

        console.log(`[CHAPA_VERIFY_ROUTE] Upgraded user ${userId} to plan ${plan}`);

        // Handle Referral & Commission
        if (referralId) {
          const referral = await tx.referral.findUnique({
            where: { id: referralId },
            include: { partner: true }
          });

          if (referral) {
            const partner = referral.partner;
            const commissionRate = partner.commissionRate || 0.15;
            const commissionAmountUsd = roundedUsdAmount * commissionRate;
            const roundedCommissionAmount = Math.round(commissionAmountUsd * 100) / 100;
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
                  month: currentMonth,
                  status: 'PAID',
                  provider: 'chapa',
                  transferId: txRef,
                  processedAt: new Date(),
                  notes: `Split payout completed automatically at checkout via Chapa (Subaccount: ${partner.chapaSubaccountId})`
                }
              });
            }
          }
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[CHAPA_VERIFY_ROUTE_ERROR]', err);
    return NextResponse.json({ error: 'Manual transaction verification failed' }, { status: 500 });
  }
}
