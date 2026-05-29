import { NextRequest, NextResponse } from 'next/server';
import { getChapa } from '@/lib/chapa/client';
import { prisma } from '@/lib/prisma';
import { PLAN_PRICING, USD_TO_ETB_FX_RATE, type SubscriptionPlanKey } from '@/lib/pricing';
import { signExternalId } from '@/lib/security';

export async function POST(req: NextRequest) {
  const signature = req.headers.get('x-chapa-signature') || req.headers.get('chapa-signature');
  const rawBody = await req.text();

  if (!signature) {
    return NextResponse.json({ error: 'Signature missing' }, { status: 400 });
  }

  const chapa = getChapa();
  const isSignatureValid = chapa.verifyWebhookSignature(rawBody, signature);

  if (!isSignatureValid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody);
    const txRef = payload.tx_ref;

    if (!txRef) {
      return NextResponse.json({ error: 'Missing transaction reference' }, { status: 400 });
    }

    // 1. Idempotency Check: check if already processed
    const alreadyProcessed = await prisma.processedWebhookEvent.findUnique({
      where: { id: txRef }
    });

    if (alreadyProcessed) {
      console.log(`[CHAPA_WEBHOOK] Transaction already processed: ${txRef}`);
      return NextResponse.json({ received: true });
    }

    // 2. Security Check: verify transaction details with Chapa API
    const verification = await chapa.verifyTransaction(txRef);
    if (verification.status !== 'success' || verification.data.status !== 'success') {
      console.warn(`[CHAPA_WEBHOOK] Transaction verify returned unsuccessful status: ${txRef}`);
      return NextResponse.json({ error: 'Transaction not successful' }, { status: 400 });
    }

    const { amount, currency, meta } = verification.data;
    const userId = meta?.userId;
    const plan = meta?.plan as SubscriptionPlanKey | undefined;
    const referralId = meta?.referralId;
    const isDeposit = meta?.type === 'deposit';

    if (!userId || (!isDeposit && !plan)) {
      console.warn(`[CHAPA_WEBHOOK] Invalid metadata in verified transaction: ${txRef}`);
      return NextResponse.json({ error: 'Invalid metadata' }, { status: 400 });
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
        // ── DEPOSIT FLOW ────────────────────────────────────────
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

        console.log(`[CHAPA_WEBHOOK] Deposited ${amount} ETB to user ${userId} wallet balance`);
      } else {
        // ── PLAN SUBSCRIPTION FLOW ───────────────────────────────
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

        console.log(`[CHAPA_WEBHOOK] Upgraded user ${userId} to plan ${plan}`);

        // ── REFERRAL & COMMISSION HANDLING ──────────────────────
        if (referralId) {
          const referral = await tx.referral.findUnique({
            where: { id: referralId },
            include: {
              partner: true
            }
          });

          if (referral) {
            const partner = referral.partner;
            const commissionRate = partner.commissionRate || 0.15;
            const commissionAmountUsd = roundedUsdAmount * commissionRate;
            const roundedCommissionAmount = Math.round(commissionAmountUsd * 100) / 100;

            // Determine if automated split was performed
            const hasSplitPayout = !!partner.chapaSubaccountId;

            // Update Referral status, LTV and active timestamps
            const isPreviouslyPending = referral.status === 'PENDING';
            await tx.referral.update({
              where: { id: referralId },
              data: {
                status: 'ACTIVE',
                lastActiveAt: new Date(),
                ltv: { increment: roundedUsdAmount }
              }
            });

            // Create Commission entry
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

            // Update Partner overall totals
            await tx.partner.update({
              where: { id: partner.id },
              data: {
                totalEarned: { increment: roundedCommissionAmount },
                ...(isPreviouslyPending ? { totalReferrals: { increment: 1 } } : {})
              }
            });

            // If automated split checkout was executed, create a corresponding completed payout record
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
              console.log(
                `[CHAPA_WEBHOOK] Automated split payout of $${roundedCommissionAmount} recorded as PAID for partner ${partner.id}`
              );
            }

            console.log(
              `[CHAPA_WEBHOOK] Referral commission of $${roundedCommissionAmount} processed for partner ${partner.id}`
            );
          }
        }
      }
    });

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[CHAPA_WEBHOOK_HANDLER_ERROR]', err);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
