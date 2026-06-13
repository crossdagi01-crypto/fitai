import { NextRequest, NextResponse } from 'next/server';
import { getActiveGyms } from '@/features/locations/api/service';
import { logger } from '@/lib/logger';

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get('search') || undefined;

    const gyms = await getActiveGyms(search);
    return NextResponse.json(gyms);
  } catch (err) {
    logger.error('[GET_GYMS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch gyms' }, { status: 500 });
  }
}
