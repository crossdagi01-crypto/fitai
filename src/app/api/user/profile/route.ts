import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const ProfileUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  weightKg: z.number().min(20).max(400).nullable().optional(),
  heightCm: z.number().min(50).max(300).nullable().optional(),
  targetWeightKg: z.number().min(20).max(400).nullable().optional(),
  goal: z.enum(['HEALTHY', 'MUSCLE_GAIN', 'WEIGHT_LOSS', 'WEIGHT_GAIN']).optional(),
  activityLevel: z
    .enum(['SEDENTARY', 'LIGHTLY_ACTIVE', 'MODERATELY_ACTIVE', 'VERY_ACTIVE', 'ATHLETE'])
    .optional(),
  daysPerWeek: z.number().min(1).max(7).optional()
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = ProfileUpdateSchema.parse(body);

    const profile = await prisma.userProfile.findUnique({ where: { userId: session.user.id } });
    let tdee: number | undefined;

    if (data.weightKg || data.heightCm || profile?.weightKg || profile?.heightCm) {
      const weight = data.weightKg ?? profile?.weightKg ?? 70;
      const height = data.heightCm ?? profile?.heightCm ?? 170;
      const age = profile?.age ?? 30;
      const activityLevel = data.activityLevel ?? profile?.activityLevel ?? 'MODERATELY_ACTIVE';
      const ACTIVITY_MULTIPLIERS: Record<string, number> = {
        SEDENTARY: 1.2,
        LIGHTLY_ACTIVE: 1.375,
        MODERATELY_ACTIVE: 1.55,
        VERY_ACTIVE: 1.725,
        ATHLETE: 1.9
      };
      // Mifflin-St Jeor
      const bmr = 10 * weight + 6.25 * height - 5 * age + 5;
      tdee = Math.round(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] ?? 1.55));
    }

    await prisma.$transaction([
      ...(data.name
        ? [prisma.user.update({ where: { id: session.user.id }, data: { name: data.name } })]
        : []),
      prisma.userProfile.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          weightKg: data.weightKg ?? null,
          heightCm: data.heightCm ?? null,
          targetWeightKg: data.targetWeightKg ?? null,
          goal: data.goal ?? 'HEALTHY',
          activityLevel: data.activityLevel ?? 'MODERATELY_ACTIVE',
          trainingDaysPerWeek: data.daysPerWeek ?? 4,
          ...(tdee ? { tdee } : {})
        },
        update: {
          ...(data.weightKg !== undefined ? { weightKg: data.weightKg } : {}),
          ...(data.heightCm !== undefined ? { heightCm: data.heightCm } : {}),
          ...(data.targetWeightKg !== undefined ? { targetWeightKg: data.targetWeightKg } : {}),
          ...(data.goal ? { goal: data.goal } : {}),
          ...(data.activityLevel ? { activityLevel: data.activityLevel } : {}),
          ...(data.daysPerWeek !== undefined ? { trainingDaysPerWeek: data.daysPerWeek } : {}),
          ...(tdee ? { tdee } : {})
        }
      })
    ]);

    return NextResponse.json({ success: true, tdee });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[PROFILE_UPDATE_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [user, profile] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, plan: true }
    }),
    prisma.userProfile.findUnique({ where: { userId: session.user.id } })
  ]);

  return NextResponse.json({ user, profile });
}
