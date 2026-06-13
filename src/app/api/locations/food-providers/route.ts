import { NextRequest, NextResponse } from 'next/server';
import { getActiveFoodProviders } from '@/features/locations/api/service';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get('search') || undefined;
    const type = searchParams.get('type') || undefined;

    const providers = await getActiveFoodProviders(search, type);
    return NextResponse.json(providers);
  } catch (err) {
    logger.error('[GET_FOOD_PROVIDERS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch food providers' }, { status: 500 });
  }
}
