import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';
import { finalizeVerifiedChapaTransaction } from '@/lib/payments/chapa-service';
import { limitApi, getClientIp } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  // ✅ SECURITY: Require authenticated session
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  // ✅ SECURITY: Rate limit by user + IP to prevent transaction enumeration
  const ip = getClientIp(req);
  const rlResult = await limitApi(`chapa-verify:${session.user.id}:${ip}`);
  if (!rlResult.allowed) {
    logger.warn('[CHAPA_VERIFY] Rate limit exceeded', { userId: session.user.id, ip });
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const txRef = searchParams.get('tx_ref');

  if (!txRef) {
    return NextResponse.json({ error: 'Missing transaction reference' }, { status: 400 });
  }

  try {
    // Verify transaction details with Chapa API
    const chapa = getChapa();
    const verification = await chapa.verifyTransaction(txRef);
    if (verification.status !== 'success' || verification.data.status !== 'success') {
      return NextResponse.json({ error: 'Transaction not successful on Chapa' }, { status: 400 });
    }

    // ✅ SECURITY: Verify this transaction belongs to the authenticated user
    const userId = verification.data.meta?.userId;
    if (userId !== session.user.id) {
      logger.warn('[CHAPA_VERIFY] User mismatch — possible IDOR attempt', {
        sessionUserId: session.user.id,
        txUserId: userId,
        txRef
      });
      return NextResponse.json(
        { error: 'Transaction does not belong to this account' },
        { status: 403 }
      );
    }

    const result = await finalizeVerifiedChapaTransaction(txRef, verification.data, 'verify');

    if (result.status === 'error') {
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      ...(result.status === 'already_processed' ? { message: 'Transaction already processed' } : {})
    });
  } catch (err) {
    logger.error('[CHAPA_VERIFY] Unhandled error', err);
    return NextResponse.json({ error: 'Manual transaction verification failed' }, { status: 500 });
  }
}
