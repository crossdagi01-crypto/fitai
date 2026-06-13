import { inngest } from '../client';
import { prisma } from '@/lib/prisma';
import { getChapa } from '@/lib/chapa/client';
import { checkAndMarkOverdueInstallments, suspendDefaultedUsers } from '@/lib/bnpl';
import { logger } from '@/lib/logger';

export const reconcilePayoutsCron = inngest.createFunction(
  {
    id: 'reconcile-payouts-cron',
    name: 'Reconcile Payouts Cron',
    triggers: [{ cron: '0 */2 * * *' }] // Run every 2 hours
  },
  async ({ step }) => {
    // ── 1. Reconcile Chapa transfers ─────────────────────────────────
    const updatedTransfers = await step.run('reconcile-chapa-transfers', async () => {
      const twoHoursAgo = new Date();
      twoHoursAgo.setHours(twoHoursAgo.getHours() - 2);

      // Only query pending payouts that haven't failed yet
      const pendingPayouts = await prisma.partnerPayout.findMany({
        where: {
          status: 'PENDING',
          createdAt: { lt: twoHoursAgo },
          NOT: {
            notes: {
              startsWith: 'Failed:'
            }
          }
        }
      });

      if (pendingPayouts.length === 0) {
        return { count: 0, success: 0, failed: 0 };
      }

      const chapa = getChapa();
      let successCount = 0;
      let failedCount = 0;

      for (const payout of pendingPayouts) {
        if (!payout.transferId) continue;

        try {
          const verifyResult = await chapa.verifyTransfer(payout.transferId);
          const status = verifyResult.data?.status;

          if (status === 'success') {
            await prisma.partnerPayout.update({
              where: { id: payout.id },
              data: {
                status: 'PAID',
                processedAt: new Date()
              }
            });
            successCount++;
          } else if (status === 'failed') {
            // Mark as failed in the notes without violating database enum constraints
            await prisma.partnerPayout.update({
              where: { id: payout.id },
              data: {
                notes: `Failed: transfer failed on verification with status: ${status}. Check provider dashboard.`,
                processedAt: new Date()
              }
            });
            failedCount++;
          }
        } catch (error) {
          logger.error(
            `[PAYOUT_CRON_ERROR] Failed to verify transfer: ${payout.transferId}`,
            error
          );
        }
      }

      return { count: pendingPayouts.length, success: successCount, failed: failedCount };
    });

    // ── 2. Check Overdue BNPL Installments ─────────────────────────────
    const bnplOverdueResult = await step.run('bnpl-overdue-check', async () => {
      return await checkAndMarkOverdueInstallments();
    });

    // ── 3. Suspend defaulted users ─────────────────────────────────────
    const suspendedCount = await step.run('bnpl-suspend-defaulted', async () => {
      return await suspendDefaultedUsers();
    });

    return {
      transfers: updatedTransfers,
      bnplOverdue: bnplOverdueResult,
      suspendedUsersCount: suspendedCount
    };
  }
);
