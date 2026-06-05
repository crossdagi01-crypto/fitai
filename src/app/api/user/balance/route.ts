import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { reconcileUserWallet } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Run dynamic anti-fraud ledger reconciliation audit
    const reconciliation = await reconcileUserWallet(session.user.id);

    if (!reconciliation.success) {
      logger.error(
        `[ANTI_FRAUD_LOCKOUT] Reconciled wallet mismatch for user ${session.user.id}. Reconciled ledger sum: ${reconciliation.reconciledBalance} ETB. Stored balance: ${reconciliation.actualBalance} ETB. Locking wallet operations.`
      );

      return NextResponse.json(
        {
          balance: 0.0,
          error: 'SECURITY_LOCK',
          message: 'Wallet reconciliation mismatch. Operations suspended for security review.'
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ balance: reconciliation.actualBalance });
  } catch (err) {
    logger.error('[GET_USER_BALANCE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to retrieve balance' }, { status: 500 });
  }
}
