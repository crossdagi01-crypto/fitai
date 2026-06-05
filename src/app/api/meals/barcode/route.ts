import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { scanBarcodeAndGetNutrition } from '@/lib/advanced-meal-planner';

// GET /api/meals/barcode?code=5901234123457 - scan barcode and get nutrition
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const code = searchParams.get('code');

    if (!code) {
      return NextResponse.json({ error: 'Missing barcode' }, { status: 400 });
    }

    const nutrition = await scanBarcodeAndGetNutrition(code);
    return NextResponse.json({ success: true, nutrition });
  } catch (err: any) {
    if (err.message === 'Product not found in any database') {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    logger.error('[BARCODE_SCAN_ERROR]', err);
    return NextResponse.json({ error: 'Failed to scan barcode' }, { status: 500 });
  }
}
