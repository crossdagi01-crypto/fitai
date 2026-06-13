import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

// GET /api/meals/foods?q=chicken&limit=20
// Searches local DB first; if results are sparse, falls back to USDA FDC API
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') ?? '';
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 50);

    // ── 1. Always search local Prisma DB first ──────────────────
    const localFoods = await prisma.food.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { brand: { contains: query, mode: 'insensitive' } }
            ]
          }
        : {},
      take: limit,
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }]
    });

    // If we have enough results from local DB, return them directly
    if (localFoods.length >= 5 || !query) {
      return NextResponse.json({
        foods: localFoods,
        source: 'local',
        total: localFoods.length
      });
    }

    // ── 2. Fall back to USDA FDC API for unresolved queries ─────
    const usdaKey = process.env.USDA_API_KEY;
    if (usdaKey) {
      try {
        const params = new URLSearchParams({
          query,
          pageSize: String(limit - localFoods.length),
          api_key: usdaKey
        });

        const response = await fetch(`https://fdc.nal.usda.gov/api/v1/foods/search?${params}`);

        if (response.ok) {
          const data = await response.json();
          const usdaFoods: typeof localFoods = [];

          for (const food of data.foods ?? []) {
            const id = String(food.fdcId);

            // Auto-persist new USDA foods to local DB for future queries
            const persisted = await prisma.food.upsert({
              where: { id },
              create: {
                id,
                name: food.description ?? 'Unknown',
                brand: food.brandOwner ?? food.brandName ?? null,
                calories:
                  food.foodNutrients?.find(
                    (n: any) => n.nutrientName === 'Energy' && n.unitName === 'KCAL'
                  )?.value ?? null,
                proteinG:
                  food.foodNutrients?.find((n: any) =>
                    n.nutrientName?.toLowerCase().includes('protein')
                  )?.value ?? null,
                carbsG:
                  food.foodNutrients?.find((n: any) =>
                    n.nutrientName?.toLowerCase().includes('carbohydrate')
                  )?.value ?? null,
                fatG:
                  food.foodNutrients?.find((n: any) =>
                    n.nutrientName?.toLowerCase().includes('total lipid')
                  )?.value ?? null,
                fiberG:
                  food.foodNutrients?.find((n: any) =>
                    n.nutrientName?.toLowerCase().includes('fiber')
                  )?.value ?? null,
                servingG: food.servingSize ?? 100,
                isCustom: false
              },
              update: {}
            });

            usdaFoods.push(persisted);
          }

          return NextResponse.json({
            foods: [...localFoods, ...usdaFoods],
            source: 'mixed',
            localCount: localFoods.length,
            usdaCount: usdaFoods.length,
            total: localFoods.length + usdaFoods.length
          });
        }
      } catch (usdaErr) {
        logger.error('[FOODS_SEARCH] USDA API call failed, returning local results only', usdaErr);
      }
    }

    // ── 3. No USDA key — return whatever we have locally ────────
    return NextResponse.json({
      foods: localFoods,
      source: 'local',
      total: localFoods.length
    });
  } catch (err) {
    logger.error('[FOODS_SEARCH_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
