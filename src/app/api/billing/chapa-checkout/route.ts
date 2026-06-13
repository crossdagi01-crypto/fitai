import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';
import { PLAN_PRICING, type SubscriptionPlanKey } from '@/lib/pricing';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const CheckoutSchema = z.object({
  plan: z.enum(['ESSENTIAL', 'PRO', 'ELITE'])
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { plan } = CheckoutSchema.parse(body);
    const planConfig = PLAN_PRICING[plan as SubscriptionPlanKey];

    const chapa = getChapa();
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const txRef = `chapa-tx-${crypto.randomUUID()}`;
    const currentMonth = new Date().toISOString().substring(0, 7);

    // Check if user is referred by an active partner
    const referral = await prisma.referral.findUnique({
      where: { userId: session.user.id },
      include: { partner: true }
    });

    // ── Auto Split-Payment via Chapa Subaccount (Gap #20) ─────────────────
    // Conditions: ACTIVE/PENDING referral + partner registered a Chapa subaccount
    type ChapaSubaccount = {
      subaccount: string;
      split_type: 'percentage' | 'flat';
      split_value: number;
    };
    let subaccounts: ChapaSubaccount[] | undefined;

    if (referral?.partner?.chapaSubaccountId && ['ACTIVE', 'PENDING'].includes(referral.status)) {
      const partner = referral.partner;
      // Cap at 50% to prevent Chapa from rejecting negative-remainder splits
      const commissionRate = Math.min(partner.commissionRate ?? 0.15, 0.5);

      subaccounts = [
        {
          subaccount: partner.chapaSubaccountId as string,
          split_type: 'percentage',
          split_value: commissionRate
        }
      ];

      const partnerShare = (planConfig.etbPrice * commissionRate).toFixed(2);
      logger.info(
        `[CHAPA_SPLIT] Partner ${partner.id} receives ${(commissionRate * 100).toFixed(1)}% ` +
          `= ${partnerShare} ETB of ${planConfig.etbPrice} ETB`
      );
    }

    // Create a pending subscription event in the ledger
    const subscriptionEvent = await prisma.subscriptionEvent.create({
      data: {
        userId: session.user.id,
        referralId: referral?.id ?? null,
        provider: 'chapa',
        eventType: 'checkout',
        amount: planConfig.etbPrice,
        amountCents: Math.round(planConfig.etbPrice * 100),
        currency: 'ETB',
        externalId: txRef,
        month: currentMonth
      }
    });

    const checkoutData = await chapa.initializeTransaction({
      amount: planConfig.etbPrice,
      currency: 'ETB',
      email: session.user.email || 'user@fitness.gnexuset.com',
      first_name: session.user.name?.split(' ')[0] || 'Client',
      last_name: session.user.name?.split(' ')[1] || 'User',
      tx_ref: txRef,
      callback_url: `${baseUrl}/api/billing/chapa-webhook`,
      return_url: `${baseUrl}/dashboard/billing?success=1&plan=${plan}&provider=chapa&tx_ref=${txRef}`,
      customization: {
        title: 'FitLife AI',
        description: 'Premium fitness program subscription'
      },
      meta: {
        userId: session.user.id,
        plan: plan,
        referralId: referral?.id ?? '',
        subscriptionEventId: subscriptionEvent.id
      },
      ...(subaccounts ? { subaccounts } : {})
    });

    return NextResponse.json({ url: checkoutData.checkout_url });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[CHAPA_CHECKOUT_ERROR]', err);
    return NextResponse.json({ error: 'Failed to create Chapa checkout session' }, { status: 500 });
  }
}
