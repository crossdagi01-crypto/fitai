import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';
import { z } from 'zod';

const DepositSchema = z.object({
  amount: z
    .number()
    .min(10, 'Minimum deposit is 10 ETB')
    .max(100000, 'Maximum deposit is 100,000 ETB')
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { amount } = DepositSchema.parse(body);

    const chapa = getChapa();
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const txRef = `chapa-dep-${crypto.randomUUID()}`;

    // NOTE: We do NOT create a DB event here.
    // The SubscriptionEvent + wallet credit happen in /api/billing/chapa-verify
    // (called after Chapa redirects the user back) or in /api/billing/chapa-webhook
    // (called by Chapa's server-to-server callback). This prevents orphaned
    // "Pending" entries appearing in the ledger for abandoned checkouts.
    const checkoutData = await chapa.initializeTransaction({
      amount: amount,
      currency: 'ETB',
      email: session.user.email || 'user@fitness.gnexuset.com',
      first_name: session.user.name?.split(' ')[0] || 'Client',
      last_name: session.user.name?.split(' ')[1] || 'User',
      tx_ref: txRef,
      callback_url: `${baseUrl}/api/billing/chapa-webhook`,
      return_url: `${baseUrl}/dashboard/wallet?success=1&amount=${amount}&provider=chapa&tx_ref=${txRef}`,
      customization: {
        title: 'Wallet Deposit',
        description: 'Fund your wallet'
      },
      meta: {
        userId: session.user.id,
        type: 'deposit',
        amount: amount
      }
    });

    return NextResponse.json({ url: checkoutData.checkout_url });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[CHAPA_DEPOSIT_ERROR]', err);
    return NextResponse.json({ error: 'Failed to create Chapa deposit session' }, { status: 500 });
  }
}
