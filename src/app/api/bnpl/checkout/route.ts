import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';
import { initializeBnplPlan } from '@/lib/bnpl';
import { PLAN_PRICING, type SubscriptionPlanKey } from '@/lib/pricing';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const BnplCheckoutSchema = z.object({
  plan: z.enum(['ESSENTIAL', 'PRO', 'ELITE']),
  installments: z.number().int().min(2).max(6).default(3)
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { plan, installments } = BnplCheckoutSchema.parse(body);

    // Initialize the BNPL plan and create scheduled payments
    const bnplDetails = await initializeBnplPlan(
      session.user.id,
      plan as SubscriptionPlanKey,
      installments
    );

    const chapa = getChapa();
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const txRef = `bnpl-tx-${crypto.randomUUID()}`;

    // Get referral details if applicable
    const referral = await prisma.referral.findUnique({
      where: { userId: session.user.id },
      include: { partner: true }
    });

    // Handle split payment commission if user was referred by a partner with a Chapa subaccount
    type ChapaSubaccount = {
      subaccount: string;
      split_type: 'percentage' | 'flat';
      split_value: number;
    };
    let subaccounts: ChapaSubaccount[] | undefined;

    if (referral?.partner?.chapaSubaccountId && ['ACTIVE', 'PENDING'].includes(referral.status)) {
      const partner = referral.partner;
      const commissionRate = Math.min(partner.commissionRate ?? 0.15, 0.5);

      subaccounts = [
        {
          subaccount: partner.chapaSubaccountId as string,
          split_type: 'percentage',
          split_value: commissionRate
        }
      ];
    }

    // Initialize transaction for the FIRST installment payment
    const checkoutData = await chapa.initializeTransaction({
      amount: bnplDetails.firstPaymentAmountEtb,
      currency: 'ETB',
      email: session.user.email || 'user@fitness.gnexuset.com',
      first_name: session.user.name?.split(' ')[0] || 'Client',
      last_name: session.user.name?.split(' ')[1] || 'User',
      tx_ref: txRef,
      callback_url: `${baseUrl}/api/billing/chapa-webhook`,
      return_url: `${baseUrl}/dashboard/billing?success=1&plan=${plan}&provider=chapa&tx_ref=${txRef}&type=bnpl`,
      customization: {
        title: 'FitLife AI BNPL Plan',
        description: `Installment 1 of ${installments} for ${plan} plan`
      },
      meta: {
        userId: session.user.id,
        plan: plan,
        referralId: referral?.id ?? '',
        type: 'bnpl',
        bnplPaymentId: bnplDetails.firstPaymentId
      },
      ...(subaccounts ? { subaccounts } : {})
    });

    // Save txRef to the payment row so we can correlate it on verify
    await prisma.bnplPayment.update({
      where: { id: bnplDetails.firstPaymentId },
      data: { txRef }
    });

    return NextResponse.json({ url: checkoutData.checkout_url });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[BNPL_CHECKOUT_ERROR]', err);
    return NextResponse.json(
      { error: 'Failed to initialize BNPL checkout session' },
      { status: 500 }
    );
  }
}
