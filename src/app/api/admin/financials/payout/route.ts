import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const AdminPayoutSchema = z.object({
  amount: z
    .number()
    .min(5, 'Minimum withdrawal payout is 5 ETB')
    .max(500000, 'Maximum is 500,000 ETB'),
  bankCode: z.string().min(1, 'Bank is required'),
  accountNumber: z.string().min(1, 'Account number is required'),
  accountName: z.string().min(1, 'Account name is required')
});

export async function POST(req: NextRequest) {
  try {
    // 1. Strict admin role check
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized: Admins only' }, { status: 401 });
    }

    const body = await req.json();
    const { amount, bankCode, accountNumber, accountName } = AdminPayoutSchema.parse(body);

    const txRef = `adm-payout-${Date.now()}`;
    const chapa = getChapa();

    // 2. Initiate Chapa transfer payout directly
    const transferResponse = await chapa.initiateTransfer({
      amount,
      currency: 'ETB',
      account_name: accountName,
      bank_code: Number(bankCode),
      account_number: accountNumber,
      reference: txRef
    });

    logger.info(
      `[ADMIN_PAYOUT_SUCCESS] Transferred ${amount} ETB to ${accountName}. Ref: ${txRef}`
    );

    // 3. Log the payout event to system audit
    await prisma.subscriptionEvent.create({
      data: {
        userId: session.user.id,
        provider: 'chapa',
        eventType: 'admin_payout_paid',
        amount: amount,
        amountCents: Math.round(amount * 100),
        currency: 'ETB',
        externalId: `${txRef}.signed`,
        month: new Date().toISOString().substring(0, 7)
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Payout initiated successfully',
      data: transferResponse
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    let errMsg = 'Failed to process admin payout';
    if (err instanceof Error) {
      errMsg = err.message;
    } else if (err && typeof err === 'object') {
      errMsg = (err as any).message || (err as any).error || JSON.stringify(err);
    } else if (typeof err === 'string') {
      errMsg = err;
    }
    logger.error('[ADMIN_PAYOUT_ERROR]', err);
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
