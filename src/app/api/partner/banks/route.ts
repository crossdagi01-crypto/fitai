import { NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { getChapa } from '@/lib/chapa/client';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'PARTNER' && session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const chapa = getChapa();
    const banks = await chapa.getBanks();
    return NextResponse.json(banks);
  } catch (err) {
    logger.error('[PARTNER_BANKS_API_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch banks' }, { status: 500 });
  }
}
