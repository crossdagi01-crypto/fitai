import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAdminAudit } from '@/features/admin/api/service';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { coachId, amount } = await req.json();

    if (!coachId || amount === undefined) {
      return NextResponse.json({ error: 'Missing coachId or amount' }, { status: 400 });
    }

    const payoutAmount = parseFloat(amount);
    if (isNaN(payoutAmount) || payoutAmount <= 0) {
      return NextResponse.json({ error: 'Invalid payout amount' }, { status: 400 });
    }

    const coach = await prisma.user.findFirst({
      where: { id: coachId, role: 'COACH' }
    });

    if (!coach) {
      return NextResponse.json(
        { error: 'Trainer not found or user is not a coach' },
        { status: 404 }
      );
    }

    const currentBalance = coach.walletBalance || 0;
    if (currentBalance < payoutAmount) {
      return NextResponse.json(
        { error: `Insufficient balance. Current balance is ${currentBalance} ETB.` },
        { status: 400 }
      );
    }

    const newBalance = Math.max(0, currentBalance - payoutAmount);
    const deductCents = Math.round(payoutAmount * 100);
    const newBalanceCents = Math.max(0, (coach.walletBalanceCents || 0) - deductCents);

    // Update the coach wallet
    const updatedCoach = await prisma.user.update({
      where: { id: coachId },
      data: {
        walletBalance: newBalance,
        walletBalanceCents: newBalanceCents
      },
      select: { id: true, name: true, walletBalance: true }
    });

    // Log admin audit activity
    await logAdminAudit({
      adminUserId: session.user.id,
      action: 'PROCESS_COACH_PAYOUT',
      targetType: 'User',
      targetId: coachId,
      details: {
        coachId,
        coachName: coach.name,
        payoutAmount,
        remainingBalance: newBalance
      }
    });

    return NextResponse.json({
      success: true,
      message: `Successfully processed payout of ${payoutAmount} ETB.`,
      trainer: updatedCoach
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
