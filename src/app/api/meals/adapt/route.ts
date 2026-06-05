import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { adaptMealPlan } from '@/lib/advanced-meal-planner';
import { z } from 'zod';

const AdaptSchema = z.object({
  weekNumber: z.number().int().positive(),
  adherenceScore: z.number().min(0).max(100),
  weightChange: z.number(),
  energyLevel: z.number().min(1).max(10),
  moodScore: z.number().min(1).max(10),
  skippedMeals: z.array(z.string()).default([]),
  dislikedMeals: z.array(z.string()).default([])
});

// POST /api/meals/adapt - adapt meal plan based on feedback
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = AdaptSchema.parse(body);

    const result = await adaptMealPlan({
      userId: session.user.id,
      ...data
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[MEALS_ADAPT_ERROR]', err);
    return NextResponse.json({ error: 'Failed to adapt meal plan' }, { status: 500 });
  }
}
