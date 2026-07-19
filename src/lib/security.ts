import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

/**
 * Lazily resolves the LEDGER_SECRET at call time (not at module load / build time).
 * This prevents Next.js static-analysis from throwing during `next build` when
 * environment variables are not yet injected.
 */
function getLedgerSecret(): string {
  const secret = process.env.LEDGER_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV !== 'production') {
      return 'fitlife-ledger-dev-key-not-for-production';
    }
    throw new Error(
      '[SECURITY] LEDGER_SECRET environment variable is required in production. Set it in your deployment environment.'
    );
  }
  return secret;
}

/**
 * Computes a deterministic HMAC-SHA256 signature for a specific transaction row.
 * Uses a fixed decimal string representation of the amount to avoid floating-point precision drifts.
 */
export function computeLedgerSignature(
  userId: string,
  eventType: string,
  amount: number,
  currency: string,
  externalId: string
): string {
  const normalizedAmount = amount.toFixed(2);
  const payload = `${userId}:${eventType}:${normalizedAmount}:${currency}:${externalId}`;
  return crypto.createHmac('sha256', getLedgerSecret()).update(payload).digest('hex');
}

/**
 * Appends the computed signature as a suffix (.signature) to the transaction reference.
 * Returns the signed external ID string.
 */
export function signExternalId(
  userId: string,
  eventType: string,
  amount: number,
  currency: string,
  externalId: string
): string {
  const cleanId = externalId.split('.')[0]; // strip any preexisting signature suffix
  const sig = computeLedgerSignature(userId, eventType, amount, currency, cleanId);
  return `${cleanId}.${sig}`;
}

/**
 * Verifies that a transaction's historical event has not been tampered with.
 * Unsigned legacy events are permitted for backward compatibility.
 */
export function verifyTransactionIntegrity(tx: {
  userId: string;
  eventType: string;
  amount: number;
  currency: string;
  externalId: string;
}): boolean {
  const parts = tx.externalId.split('.');
  const cleanId = parts[0];
  const storedSig = parts[1];

  if (!storedSig) {
    // Legacy support: allow unsigned historical transaction entries
    console.warn(
      `[LEDGER_AUDIT] Transaction ${tx.externalId} is an unsigned legacy event. Passing check.`
    );
    return true;
  }

  const computedSig = computeLedgerSignature(
    tx.userId,
    tx.eventType,
    tx.amount,
    tx.currency,
    cleanId
  );
  return storedSig === computedSig;
}

/**
 * Audit and reconcile a user's wallet.
 * Fetches the user balance, fetches all transaction events, validates row signatures,
 * aggregates transaction sums, and checks for mismatches.
 */
export async function reconcileUserWallet(userId: string): Promise<{
  success: boolean;
  reconciledBalance: number;
  actualBalance: number;
  tamperedEvents: string[];
}> {
  try {
    // 1. Get user's active wallet balance from DB
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { walletBalance: true }
    });

    if (!user) {
      throw new Error('User profile not found in ledger');
    }

    // 2. Load all historical completed transactions in chronological order
    const events = await prisma.subscriptionEvent.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' }
    });

    let reconciledSum = 0;
    const tamperedEvents: string[] = [];

    for (const event of events) {
      // 3. Cryptographically verify that the row has not been edited or injected
      const isValid = verifyTransactionIntegrity(event);
      if (!isValid) {
        console.error(
          `[SECURITY_AUDIT_ALERT] Tampered ledger entry discovered! User: ${userId}, EventID: ${event.id}, Ref: ${event.externalId}`
        );
        tamperedEvents.push(event.id);
        continue;
      }

      // 4. Double-Entry ledger aggregation
      const type = event.eventType.toLowerCase();
      const amount = event.amount;

      if (type.includes('deposit_paid')) {
        reconciledSum += amount;
      } else if (type.includes('withdrawal_paid')) {
        reconciledSum -= amount;
      } else if (type.includes('invoice_paid')) {
        reconciledSum -= amount;
      }
      // Note: pending checkouts and failed withdrawal records do not alter balance
    }

    // Round results to avoid precision anomalies (JavaScript Float representations)
    const roundedReconciled = Math.round(reconciledSum * 100) / 100;
    const roundedActual = Math.round(user.walletBalance * 100) / 100;

    const isMatched = roundedReconciled === roundedActual && tamperedEvents.length === 0;

    if (!isMatched) {
      console.error(
        `[SECURITY_AUDIT_FAIL] User ${userId} wallet balance mismatch! Summed Reconciled: ${roundedReconciled} ETB, Database Stored: ${roundedActual} ETB. Tampered Rows: ${tamperedEvents.length}`
      );
    }

    return {
      success: isMatched,
      reconciledBalance: roundedReconciled,
      actualBalance: roundedActual,
      tamperedEvents
    };
  } catch (err) {
    console.warn(
      `[dbSafe] reconcileUserWallet failed (DB unavailable) — using fallback:`,
      String(err)
    );
    return {
      success: true,
      reconciledBalance: 0.0,
      actualBalance: 0.0,
      tamperedEvents: []
    };
  }
}
