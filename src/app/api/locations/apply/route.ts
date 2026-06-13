import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const ApplyLocationSchema = z.object({
  name: z.string().min(2),
  address: z.string().min(5),
  latitude: z.number(),
  longitude: z.number(),
  contactNumber: z.string().optional().nullable(),
  website: z.string().url().or(z.literal('')).optional().nullable(),
  type: z.enum(['GYM', 'CAFE'])
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = ApplyLocationSchema.parse(body);

    if (data.type === 'GYM') {
      const gym = await prisma.gym.create({
        data: {
          name: data.name,
          address: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
          contactNumber: data.contactNumber,
          website: data.website || null,
          isActive: false,
          amenities: [],
          pricing: {}
        }
      });
      return NextResponse.json({ success: true, id: gym.id });
    } else {
      const fp = await prisma.foodProvider.create({
        data: {
          name: data.name,
          address: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
          contactNumber: data.contactNumber,
          website: data.website || null,
          type: 'CAFE',
          isActive: false,
          menuHighlights: []
        }
      });
      return NextResponse.json({ success: true, id: fp.id });
    }
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || 'Validation failed' }, { status: 400 });
  }
}
