import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { generateShoppingListWithPrices } from '@/lib/advanced-meal-planner';

// GET /api/meals/shopping-list?mealPlanId=...&location=... - generate shopping list
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const mealPlanId = searchParams.get('mealPlanId');
    const location = searchParams.get('location') ?? 'Addis Ababa';

    if (!mealPlanId) {
      return NextResponse.json({ error: 'Missing mealPlanId' }, { status: 400 });
    }

    const shoppingList = await generateShoppingListWithPrices(mealPlanId, location);
    return NextResponse.json({ success: true, ...shoppingList });
  } catch (err: any) {
    logger.error('[SHOPPING_LIST_ERROR]', err);
    return NextResponse.json({ error: 'Failed to generate shopping list' }, { status: 500 });
  }
}
