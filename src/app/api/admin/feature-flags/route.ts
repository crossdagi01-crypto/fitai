import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { z } from 'zod';

const FlagSchema = z.object({
  name: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9_]+$/, {
      message: 'name must be lowercase alphanumeric with underscores only'
    }),
  label: z.string().min(2).max(128),
  description: z.string().optional(),
  enabled: z.boolean().default(false),
  allowedPlans: z.string().optional(), // e.g. "PRO,ELITE"
  rolloutPercent: z.number().int().min(0).max(100).optional(),
  expiresAt: z.string().datetime().optional()
});

async function requireAdmin(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return null;
  }
  return session;
}

// GET /api/admin/feature-flags — list all flags
export async function GET(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const flags = await prisma.featureFlag.findMany({
      orderBy: [{ enabled: 'desc' }, { updatedAt: 'desc' }]
    });
    return NextResponse.json({ flags });
  } catch (err) {
    logger.error('[FEATURE_FLAGS_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/admin/feature-flags — create a new flag
export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = FlagSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 422 }
      );
    }

    const { name, label, description, enabled, allowedPlans, rolloutPercent, expiresAt } =
      parsed.data;

    const flag = await prisma.featureFlag.create({
      data: {
        name,
        label,
        description,
        enabled,
        allowedPlans,
        rolloutPercent,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        createdById: session.user.id
      }
    });

    logger.info('[FEATURE_FLAGS] Created flag', { name, createdById: session.user.id });
    return NextResponse.json({ flag }, { status: 201 });
  } catch (err: unknown) {
    if ((err as any)?.code === 'P2002') {
      return NextResponse.json({ error: `A flag with that name already exists` }, { status: 409 });
    }
    logger.error('[FEATURE_FLAGS_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PATCH /api/admin/feature-flags — update a flag by name
export async function PATCH(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, ...updates } = body as { name: string } & Partial<z.infer<typeof FlagSchema>>;

    if (!name) {
      return NextResponse.json({ error: 'Flag name is required' }, { status: 400 });
    }

    const flag = await prisma.featureFlag.update({
      where: { name },
      data: {
        ...updates,
        expiresAt: updates.expiresAt ? new Date(updates.expiresAt) : undefined
      }
    });

    logger.info('[FEATURE_FLAGS] Updated flag', { name, adminId: session.user.id });
    return NextResponse.json({ flag });
  } catch (err: unknown) {
    if ((err as any)?.code === 'P2025') {
      return NextResponse.json({ error: 'Flag not found' }, { status: 404 });
    }
    logger.error('[FEATURE_FLAGS_PATCH_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/admin/feature-flags?name=<flag_name>
export async function DELETE(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const name = req.nextUrl.searchParams.get('name');
  if (!name) {
    return NextResponse.json({ error: 'name query param is required' }, { status: 400 });
  }

  try {
    await prisma.featureFlag.delete({ where: { name } });
    logger.info('[FEATURE_FLAGS] Deleted flag', { name, adminId: session.user.id });
    return NextResponse.json({ deleted: true });
  } catch (err: unknown) {
    if ((err as any)?.code === 'P2025') {
      return NextResponse.json({ error: 'Flag not found' }, { status: 404 });
    }
    logger.error('[FEATURE_FLAGS_DELETE_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
