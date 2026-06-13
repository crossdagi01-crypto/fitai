import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const role = session.user.role;

    if (role === 'GYM') {
      const gym = await prisma.gym.update({
        where: { userId: session.user.id },
        data: {
          description: body.description ?? undefined,
          amenities: body.amenities ?? undefined,
          pricing: body.pricing ?? undefined,
          openingHours: body.openingHours ?? undefined,
          imageUrl: body.imageUrl ?? undefined,
          contactNumber: body.contactNumber ?? undefined,
          website: body.website ?? undefined
        }
      });
      return NextResponse.json({ success: true, profile: gym });
    } else if (role === 'CAFE') {
      const cafe = await prisma.foodProvider.update({
        where: { userId: session.user.id },
        data: {
          description: body.description ?? undefined,
          menuHighlights: body.menuHighlights ?? undefined,
          openingHours: body.openingHours ?? undefined,
          imageUrl: body.imageUrl ?? undefined,
          contactNumber: body.contactNumber ?? undefined,
          website: body.website ?? undefined,
          deliveryEnabled: body.deliveryEnabled !== undefined ? body.deliveryEnabled : undefined,
          deliveryDetails: body.deliveryDetails ?? undefined
        }
      });
      return NextResponse.json({ success: true, profile: cafe });
    }

    return NextResponse.json({ error: 'Forbidden: Invalid partner role' }, { status: 403 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
