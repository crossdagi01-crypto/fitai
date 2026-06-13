import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAllGymsAdmin, createGym } from '@/features/locations/api/service';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const createGymSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  address: z.string().min(1, 'Address is required'),
  latitude: z.number({ message: 'Latitude is required' }),
  longitude: z.number({ message: 'Longitude is required' }),
  contactNumber: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  amenities: z.array(z.string()).default([]),
  pricing: z.any().optional(),
  openingHours: z.any().optional(),
  isActive: z.boolean().optional()
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const gyms = await getAllGymsAdmin();
    return NextResponse.json(gyms);
  } catch (err) {
    logger.error('[ADMIN_GET_GYMS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch gyms' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createGymSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const gym = await createGym(session.user.id, parsed.data);
    return NextResponse.json(gym, { status: 201 });
  } catch (err) {
    logger.error('[ADMIN_CREATE_GYM_ERROR]', err);
    return NextResponse.json({ error: 'Failed to create gym' }, { status: 500 });
  }
}
