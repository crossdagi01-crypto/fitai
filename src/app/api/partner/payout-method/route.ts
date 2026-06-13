import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getChapa } from '@/lib/chapa/client';
import { z } from 'zod';

const PayoutMethodSchema = z.object({
  payoutMethod: z.enum(['bank_transfer', 'paypal', 'mpesa']),
  bankDetails: z
    .object({
      businessName: z.string().min(2, 'Business name must be at least 2 characters'),
      accountName: z.string().min(2, 'Account name must be at least 2 characters'),
      bankCode: z.string().min(1, 'Please select a bank'),
      accountNumber: z.string().min(5, 'Account number must be at least 5 digits')
    })
    .optional()
});

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let isPartner = session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    const partner = await prisma.partner.findUnique({
      where: { userId: session.user.id }
    });
    if (partner) {
      isPartner = true;
    }
  }

  if (!isPartner) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = PayoutMethodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }

    const { payoutMethod, bankDetails } = parsed.data;

    const partner = await prisma.partner.findUnique({
      where: { userId: session.user.id }
    });

    if (!partner) {
      return NextResponse.json({ error: 'Partner profile not found' }, { status: 404 });
    }

    let chapaSubaccountId: string | null = partner.chapaSubaccountId;

    if (payoutMethod === 'bank_transfer' && bankDetails) {
      // Create subaccount on Chapa using partner details
      const chapa = getChapa();
      try {
        const subaccount = await chapa.createSubaccount({
          business_name: bankDetails.businessName,
          account_name: bankDetails.accountName,
          bank_code: bankDetails.bankCode,
          account_number: bankDetails.accountNumber,
          split_type: 'percentage',
          split_value: partner.commissionRate
        });

        if (subaccount.status === 'success' && subaccount.subaccount_id) {
          chapaSubaccountId = subaccount.subaccount_id;
        } else {
          logger.warn(
            '[CHAPA_SUBACCOUNT] Create subaccount response did not return success status:',
            subaccount
          );
        }
      } catch (err: any) {
        logger.error('[CHAPA_SUBACCOUNT_ERROR]', err);
        return NextResponse.json(
          { error: `Chapa subaccount creation failed: ${err.message || err}` },
          { status: 500 }
        );
      }
    } else {
      // Clear subaccount if they switched away from bank transfer (optional)
      chapaSubaccountId = null;
    }

    await prisma.partner.update({
      where: { userId: session.user.id },
      data: {
        payoutMethod,
        chapaSubaccountId,
        payoutDetails: bankDetails ? (bankDetails as any) : null
      }
    });

    return NextResponse.json({ success: true, chapaSubaccountId });
  } catch (err: any) {
    logger.error('[PAYOUT_METHOD_PATCH_ERROR]', err);
    return NextResponse.json({ error: 'Failed to save payout method' }, { status: 500 });
  }
}
