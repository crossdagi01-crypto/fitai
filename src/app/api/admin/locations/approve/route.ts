import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logAdminAudit } from '@/features/admin/api/service';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { applicationId, type, initialEmail, initialPassword } = await req.json();

    if (!applicationId || !type || !initialEmail || !initialPassword) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (type !== 'GYM' && type !== 'CAFE') {
      return NextResponse.json({ error: 'Invalid location type' }, { status: 400 });
    }

    const emailNormalized = initialEmail.toLowerCase().trim();

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: emailNormalized }
    });

    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 400 });
    }

    // Verify application exists and is not already active/owned
    let applicationName = '';
    if (type === 'GYM') {
      const gym = await prisma.gym.findUnique({
        where: { id: applicationId }
      });
      if (!gym) return NextResponse.json({ error: 'Gym application not found' }, { status: 404 });
      if (gym.isActive && gym.userId) {
        return NextResponse.json({ error: 'Gym is already verified' }, { status: 400 });
      }
      applicationName = gym.name;
    } else {
      const cafe = await prisma.foodProvider.findUnique({
        where: { id: applicationId }
      });
      if (!cafe) return NextResponse.json({ error: 'Cafe application not found' }, { status: 404 });
      if (cafe.isActive && cafe.userId) {
        return NextResponse.json({ error: 'Cafe is already verified' }, { status: 400 });
      }
      applicationName = cafe.name;
    }

    // Hash the initial password
    const hashedPassword = await bcrypt.hash(initialPassword, 10);

    // Create the User transactionally with updating the application status
    const result = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: emailNormalized,
          password: hashedPassword,
          name: applicationName,
          role: type
        }
      });

      if (type === 'GYM') {
        const updatedGym = await tx.gym.update({
          where: { id: applicationId },
          data: {
            userId: newUser.id,
            isActive: true
          }
        });
        return { user: newUser, location: updatedGym };
      } else {
        const updatedCafe = await tx.foodProvider.update({
          where: { id: applicationId },
          data: {
            userId: newUser.id,
            isActive: true
          }
        });
        return { user: newUser, location: updatedCafe };
      }
    });

    // Log admin audit activity
    await logAdminAudit({
      adminUserId: session.user.id,
      action: type === 'GYM' ? 'APPROVE_GYM' : 'APPROVE_FOOD_PROVIDER',
      targetType: type === 'GYM' ? 'Gym' : 'FoodProvider',
      targetId: applicationId,
      details: {
        name: applicationName,
        ownerUserId: result.user.id,
        ownerEmail: emailNormalized
      }
    });

    return NextResponse.json({
      success: true,
      message: `${type === 'GYM' ? 'Gym' : 'Cafe'} approved successfully.`,
      owner: { id: result.user.id, email: result.user.email }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
