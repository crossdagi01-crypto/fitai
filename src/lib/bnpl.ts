/**
 * Buy Now Pay Later (BNPL) Installment Tracker (Gap #22)
 * Handles payment installment plans, schedules, notifications, overdue checks, and suspension.
 */

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { PLAN_PRICING, type SubscriptionPlanKey } from '@/lib/pricing';

export interface BnplPlanCreationResult {
  planId: string;
  firstPaymentId: string;
  firstPaymentAmountEtb: number;
}

/**
 * Initializes a new BNPL Plan for a user with the specified plan and installment count.
 * Creates the BnplPlan and BnplPayment schedules in a transaction.
 */
export async function initializeBnplPlan(
  userId: string,
  planKey: SubscriptionPlanKey,
  installmentsCount: number = 3
): Promise<BnplPlanCreationResult> {
  const planConfig = PLAN_PRICING[planKey];
  if (!planConfig) {
    throw new Error(`Invalid plan key: ${planKey}`);
  }

  const totalAmountEtb = planConfig.etbPrice;
  const totalCents = Math.round(totalAmountEtb * 100);

  // Divide the amount as evenly as possible. Distribute remainder to the first installment.
  const baseCents = Math.floor(totalCents / installmentsCount);
  const remainderCents = totalCents % installmentsCount;

  const installmentDetails = Array.from({ length: installmentsCount }, (_, index) => {
    const installmentNo = index + 1;
    const isFirst = installmentNo === 1;
    const cents = baseCents + (isFirst ? remainderCents : 0);
    const amountEtb = cents / 100;

    // Due date is in multiples of 30 days. First installment is due immediately.
    const dueDate = new Date();
    if (!isFirst) {
      dueDate.setDate(dueDate.getDate() + 30 * index);
    }

    return {
      installmentNo,
      amountEtb,
      amountCents: cents,
      dueDate,
      status: isFirst ? 'PENDING' : 'PENDING'
    };
  });

  const nextDueDate = installmentDetails[1]?.dueDate ?? new Date();

  return await prisma.$transaction(async (tx) => {
    // Suspend/Cancel any active BNPL plans for the user to avoid multiple open debts
    await tx.bnplPlan.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'CANCELLED', cancelledAt: new Date(), notes: 'Replaced by a new BNPL plan' }
    });

    const newPlan = await tx.bnplPlan.create({
      data: {
        userId,
        plan: planKey,
        totalAmountEtb,
        totalCents,
        installments: installmentsCount,
        paidInstallments: 0,
        status: 'ACTIVE',
        nextDueDate,
        startDate: new Date()
      }
    });

    // Create the individual installment rows
    const payments = await Promise.all(
      installmentDetails.map((inst) =>
        tx.bnplPayment.create({
          data: {
            bnplPlanId: newPlan.id,
            installmentNo: inst.installmentNo,
            amountEtb: inst.amountEtb,
            amountCents: inst.amountCents,
            dueDate: inst.dueDate,
            status: 'PENDING'
          }
        })
      )
    );

    const firstPayment = payments.find((p) => p.installmentNo === 1)!;

    logger.info('[BNPL_SERVICE] BNPL plan initialized', {
      userId,
      planKey,
      planId: newPlan.id,
      totalAmountEtb,
      installmentsCount
    });

    return {
      planId: newPlan.id,
      firstPaymentId: firstPayment.id,
      firstPaymentAmountEtb: firstPayment.amountEtb
    };
  });
}

/**
 * Handles processing of a successful payment event for a BNPL installment.
 * Transitioning status, incrementing metrics, upgrading user plan, and creating ledger entries.
 */
export async function finalizeBnplPayment(
  paymentId: string,
  txRef: string,
  verifiedAmountEtb: number,
  source: string = 'webhook'
): Promise<boolean> {
  const tag = `[BNPL_${source.toUpperCase()}]`;

  return await prisma.$transaction(async (tx) => {
    const payment = await tx.bnplPayment.findUnique({
      where: { id: paymentId },
      include: { plan: true }
    });

    if (!payment) {
      logger.error(`${tag} Installment payment not found`, { paymentId });
      throw new Error(`BNPL Payment not found: ${paymentId}`);
    }

    if (payment.status === 'PAID') {
      logger.info(`${tag} Installment already paid`, { paymentId });
      return true;
    }

    // Update payment row
    await tx.bnplPayment.update({
      where: { id: paymentId },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        txRef
      }
    });

    const currentMonth = new Date().toISOString().substring(0, 7);

    // Create a ledger event for the successful subscription billing installment
    await tx.subscriptionEvent.create({
      data: {
        userId: payment.plan.userId,
        provider: 'chapa',
        eventType: `bnpl_installment_${payment.installmentNo}`,
        amount: payment.amountEtb,
        amountCents: payment.amountCents,
        currency: 'ETB',
        externalId: txRef,
        month: currentMonth
      }
    });

    // Update the parent BNPL plan
    const updatedPaidCount = payment.plan.paidInstallments + 1;
    const isCompleted = updatedPaidCount >= payment.plan.installments;

    // Find the next unpaid installment to update the due date
    const nextUnpaid = await tx.bnplPayment.findFirst({
      where: {
        bnplPlanId: payment.bnplPlanId,
        status: 'PENDING',
        installmentNo: { gt: payment.installmentNo }
      },
      orderBy: { installmentNo: 'asc' }
    });

    await tx.bnplPlan.update({
      where: { id: payment.bnplPlanId },
      data: {
        paidInstallments: updatedPaidCount,
        status: isCompleted ? 'COMPLETED' : 'ACTIVE',
        completedAt: isCompleted ? new Date() : null,
        nextDueDate: nextUnpaid ? nextUnpaid.dueDate : payment.plan.nextDueDate
      }
    });

    // Update User plan to active tier if they paid the first installment (or are continuing active payments)
    await tx.user.update({
      where: { id: payment.plan.userId },
      data: { plan: payment.plan.plan as any }
    });

    logger.info(`${tag} Installment paid successfully`, {
      planId: payment.bnplPlanId,
      installmentNo: payment.installmentNo,
      isCompleted,
      userId: payment.plan.userId
    });

    return true;
  });
}

/**
 * Sweeper function to verify all pending BNPL installment due dates.
 * Flags overdue installments and changes parent plans to OVERDUE status.
 */
export async function checkAndMarkOverdueInstallments(): Promise<{
  overduePaymentsCount: number;
  overduePlansCount: number;
}> {
  const now = new Date();

  // Find all pending installments past their due date
  const overduePayments = await prisma.bnplPayment.findMany({
    where: {
      status: 'PENDING',
      dueDate: { lt: now }
    },
    include: { plan: true }
  });

  if (overduePayments.length === 0) {
    return { overduePaymentsCount: 0, overduePlansCount: 0 };
  }

  const overduePlansIds = new Set<string>();

  await prisma.$transaction(async (tx) => {
    for (const payment of overduePayments) {
      await tx.bnplPayment.update({
        where: { id: payment.id },
        data: { status: 'OVERDUE' }
      });
      overduePlansIds.add(payment.bnplPlanId);
    }

    for (const planId of overduePlansIds) {
      await tx.bnplPlan.update({
        where: { id: planId },
        data: { status: 'OVERDUE' }
      });
    }
  });

  logger.info('[BNPL_SERVICE] Swept overdue installments', {
    overduePaymentsCount: overduePayments.length,
    overduePlansCount: overduePlansIds.size
  });

  return {
    overduePaymentsCount: overduePayments.length,
    overduePlansCount: overduePlansIds.size
  };
}

/**
 * Suspends platform access/subscription tier for users with defaulted (overdue) BNPL plans.
 */
export async function suspendDefaultedUsers(): Promise<number> {
  const overduePlans = await prisma.bnplPlan.findMany({
    where: { status: 'OVERDUE' },
    select: { userId: true, plan: true }
  });

  if (overduePlans.length === 0) {
    return 0;
  }

  let suspensionCount = 0;

  await prisma.$transaction(async (tx) => {
    for (const plan of overduePlans) {
      // Degrade plan to FREE/basic and suspend usage
      const user = await tx.user.findUnique({
        where: { id: plan.userId },
        select: { plan: true }
      });

      if (user && user.plan !== 'FREE') {
        await tx.user.update({
          where: { id: plan.userId },
          data: {
            plan: 'FREE' // Downgrade to FREE
          }
        });

        // Add a notification for user
        await tx.notification.create({
          data: {
            userId: plan.userId,
            title: 'Subscription Suspended (Overdue BNPL)',
            body: `Your access to the ${plan.plan} plan has been suspended due to an overdue installment. Please make a payment to resume.`,
            category: 'billing',
            status: 'unread'
          }
        });

        suspensionCount++;
      }
    }
  });

  logger.info('[BNPL_SERVICE] Suspended defaulted users', { suspensionCount });
  return suspensionCount;
}
