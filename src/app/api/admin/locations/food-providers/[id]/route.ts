import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateFoodProvider, deleteFoodProvider } from '@/features/locations/api/service';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const updateFoodProviderSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  description: z.string().optional().nullable(),
  address: z.string().min(1, 'Address is required').optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  contactNumber: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  type: z.string().optional(),
  deliveryEnabled: z.boolean().optional(),
  deliveryDetails: z.string().optional().nullable(),
  menuHighlights: z.any().optional(),
  openingHours: z.any().optional(),
  isActive: z.boolean().optional()
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { id } = await params;
    const provider = await prisma.foodProvider.findUnique({ where: { id } });
    if (!provider) {
      return NextResponse.json({ error: 'Food provider not found' }, { status: 404 });
    }
    return NextResponse.json(provider);
  } catch (err) {
    logger.error('[ADMIN_GET_FOOD_PROVIDER_BY_ID_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch food provider' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = updateFoodProviderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const provider = await updateFoodProvider(session.user.id, id, parsed.data);
    return NextResponse.json(provider);
  } catch (err) {
    logger.error('[ADMIN_PATCH_FOOD_PROVIDER_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update food provider' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { id } = await params;
    await deleteFoodProvider(session.user.id, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error('[ADMIN_DELETE_FOOD_PROVIDER_ERROR]', err);
    return NextResponse.json({ error: 'Failed to delete food provider' }, { status: 500 });
  }
}
