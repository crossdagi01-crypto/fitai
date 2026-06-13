import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
      select: { selectedGymId: true, selectedFoodProviderId: true }
    });

    return NextResponse.json({ profile });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { selectedGymId, selectedFoodProviderId } = await req.json();

    const profile = await prisma.userProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        selectedGymId: selectedGymId || null,
        selectedFoodProviderId: selectedFoodProviderId || null
      },
      update: {
        selectedGymId: selectedGymId !== undefined ? selectedGymId : undefined,
        selectedFoodProviderId:
          selectedFoodProviderId !== undefined ? selectedFoodProviderId : undefined
      }
    });

    // Also fetch the names of selected providers if any, to return clean UI details
    let gymName = null;
    let cafeName = null;

    if (profile.selectedGymId) {
      const gym = await prisma.gym.findUnique({
        where: { id: profile.selectedGymId },
        select: { name: true }
      });
      gymName = gym?.name || null;
    }
    if (profile.selectedFoodProviderId) {
      const cafe = await prisma.foodProvider.findUnique({
        where: { id: profile.selectedFoodProviderId },
        select: { name: true }
      });
      cafeName = cafe?.name || null;
    }

    return NextResponse.json({
      success: true,
      profile: {
        ...profile,
        gymName,
        cafeName
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
