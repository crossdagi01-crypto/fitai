/**
 * Chapa Payment API Routes
 * POST /api/chapa/subscribe  — initiate subscription payment
 * GET  /api/chapa/verify     — verify payment by tx_ref
 */

import { auth } from '@/lib/auth';
import { initiateChapaPayment, verifyChapaPayment, getChapaPricingTiers } from '@/lib/chapa/client';
import { logger } from '@/lib/logger';

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { planId, currency = 'ETB' } = await request.json();

    // Resolve plan amount from local pricing config (no DB table needed)
    const tiers = getChapaPricingTiers();
    const planKey = (planId as string)?.toUpperCase().replace('PLAN-', '') as keyof typeof tiers;
    const plan = tiers[planKey];

    if (!plan) {
      return Response.json({ error: 'Plan not found' }, { status: 404 });
    }

    const amount = currency === 'USD' ? plan.usdPrice : plan.etbPrice;

    const payment = await initiateChapaPayment(
      session.user.id,
      amount,
      currency as 'ETB' | 'USD' | 'KES',
      'subscription'
    );

    return Response.json(payment);
  } catch (error) {
    logger.error('[API] Chapa subscribe error:', error);
    return Response.json({ error: 'Payment initialization failed' }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tx_ref = searchParams.get('tx_ref');

    if (!tx_ref) {
      return Response.json({ error: 'Missing tx_ref' }, { status: 400 });
    }

    const result = await verifyChapaPayment(tx_ref);
    return Response.json(result);
  } catch (error) {
    logger.error('[API] Chapa verify error:', error);
    return Response.json({ error: 'Verification failed' }, { status: 500 });
  }
}
