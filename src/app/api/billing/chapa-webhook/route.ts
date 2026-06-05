import { NextRequest, NextResponse } from 'next/server';
import { getChapa } from '@/lib/chapa/client';
import { finalizeVerifiedChapaTransaction } from '@/lib/payments/chapa-service';
import { logger } from '@/lib/logger';
import { getClientIp, limitWebhook } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  // ✅ SECURITY: Apply webhook rate limiting by IP to avoid flooding/denial of service
  const ip = getClientIp(req);
  const rlResult = await limitWebhook(ip);
  if (!rlResult.allowed) {
    logger.warn('[CHAPA_WEBHOOK] Rate limit exceeded', { ip });
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const signature = req.headers.get('x-chapa-signature') || req.headers.get('chapa-signature');
  const rawBody = await req.text();

  if (!signature) {
    return NextResponse.json({ error: 'Signature missing' }, { status: 400 });
  }

  const chapa = getChapa();
  const isSignatureValid = chapa.verifyWebhookSignature(rawBody, signature);

  if (!isSignatureValid) {
    logger.warn('[CHAPA_WEBHOOK] Invalid signature rejected');
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody);
    const txRef = payload.tx_ref;

    if (!txRef) {
      return NextResponse.json({ error: 'Missing transaction reference' }, { status: 400 });
    }

    // Verify transaction details with Chapa API
    const verification = await chapa.verifyTransaction(txRef);
    if (verification.status !== 'success' || verification.data.status !== 'success') {
      logger.warn('[CHAPA_WEBHOOK] Transaction verify returned unsuccessful status', { txRef });
      return NextResponse.json({ error: 'Transaction not successful' }, { status: 400 });
    }

    const result = await finalizeVerifiedChapaTransaction(txRef, verification.data, 'webhook');

    if (result.status === 'error') {
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    logger.error('[CHAPA_WEBHOOK] Unhandled error', err);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
