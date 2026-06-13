import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { updateGym, deleteGym } from '@/features/locations/api/service';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const updateGymSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  description: z.string().optional().nullable(),
  address: z.string().min(1, 'Address is required').optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  contactNumber: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  amenities: z.array(z.string()).optional(),
  pricing: z.any().optional(),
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
    const gym = await prisma.gym.findUnique({ where: { id } });
    if (!gym) {
      return NextResponse.json({ error: 'Gym not found' }, { status: 404 });
    }
    return NextResponse.json(gym);
  } catch (err) {
    logger.error('[ADMIN_GET_GYM_BY_ID_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch gym' }, { status: 500 });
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
    const parsed = updateGymSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const gym = await updateGym(session.user.id, id, parsed.data);
    return NextResponse.json(gym);
  } catch (err) {
    logger.error('[ADMIN_PATCH_GYM_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update gym' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { id } = await params;
    await deleteGym(session.user.id, id);
    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error('[ADMIN_DELETE_GYM_ERROR]', err);
    return NextResponse.json({ error: 'Failed to delete gym' }, { status: 500 });
  }
}
