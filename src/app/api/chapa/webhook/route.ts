/**
 * Chapa Webhook Handler
 * Receives payment notifications from Chapa
 */

import { handleChapaWebhook } from '@/lib/chapa/client';

/**
 * POST /api/chapa/webhook
 * Handle Chapa webhook events
 */
export async function POST(request: Request) {
  try {
    const payload = await request.json();

    console.log('[Webhook] Received Chapa event:', {
      event: payload.event,
      tx_ref: payload.tx_ref,
      status: payload.status
    });

    // Process webhook
    await handleChapaWebhook(payload);

    return Response.json({ status: 'ok', message: 'Webhook processed' });
  } catch (error) {
    console.error('[Webhook] Error processing Chapa webhook:', error);
    return Response.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

/**
 * GET /api/chapa/webhook
 * Health check for webhook endpoint
 */
export async function GET() {
  return Response.json({
    status: 'ok',
    message: 'Chapa webhook endpoint is active',
    timestamp: new Date().toISOString()
  });
}
