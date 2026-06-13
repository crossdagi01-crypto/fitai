import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch active BNPL plans for this user
    const bnplPlans = await prisma.bnplPlan.findMany({
      where: {
        userId: session.user.id,
        status: { not: 'COMPLETED' }
      },
      include: {
        payments: {
          orderBy: { dueDate: 'asc' }
        }
      }
    });

    // Format response
    const plans = bnplPlans.map((plan) => ({
      id: plan.id,
      planName: plan.planName,
      totalAmount: plan.totalAmount,
      amountPaid: plan.amountPaid,
      status: plan.status,
      totalInstallments: plan.totalInstallments,
      createdAt: plan.createdAt,
      payments: plan.payments.map((p) => ({
        id: p.id,
        installmentNumber: p.installmentNumber,
        amount: p.amount,
        dueDate: p.dueDate,
        status: p.status,
        paidDate: p.paidDate
      }))
    }));

    return NextResponse.json({ plans }, { status: 200 });
  } catch (error) {
    console.error('[BNPL_STATUS_ERROR]', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
