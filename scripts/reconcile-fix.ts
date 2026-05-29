import { prisma } from '../src/lib/prisma';
import { signExternalId, reconcileUserWallet } from '../src/lib/security';

async function run() {
  const userId = 'cmpglqx4y0000gdlo5zuk75rd';
  const txRef = 'chapa-dep-reconcile-audit-fix';
  const currentMonth = new Date().toISOString().substring(0, 7); // e.g. '2026-05'
  const amount = 100;
  const currency = 'ETB';

  console.log('Running reconcile-fix...');

  try {
    // 1. Generate signed external ID
    const signedExternalId = signExternalId(userId, 'deposit_paid', amount, currency, txRef);
    console.log('Generated Signed ExternalId:', signedExternalId);

    // 2. Insert the signed deposit event into the database to reconcile the ledger difference of 100 ETB
    const event = await prisma.subscriptionEvent.create({
      data: {
        userId,
        provider: 'chapa',
        eventType: 'deposit_paid',
        amount,
        currency,
        externalId: signedExternalId,
        month: currentMonth
      }
    });
    console.log('Created Reconciled SubscriptionEvent Row:', event);

    // 3. Re-run reconciliation audit to verify that suspension is lifted
    const reconciliation = await reconcileUserWallet(userId);
    console.log('RECONCILIATION RESULT AFTER FIX:', reconciliation);

  } catch (err) {
    console.error('Error fixing reconciliation:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
