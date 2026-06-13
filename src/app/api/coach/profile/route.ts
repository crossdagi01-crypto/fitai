import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const CoachProfileSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  bio: z.string().min(10, 'Bio must be at least 10 characters'),
  monthlyPrice: z.number().min(0, 'Monthly price must be positive'),
  experienceYears: z.number().min(0, 'Experience years must be positive'),
  specialties: z.array(z.string()).min(1, 'Select at least one specialty')
});

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'COACH' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const profile = await prisma.coachProfile.findUnique({
      where: { userId: session.user.id }
    });

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, profile });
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

    if (session.user.role !== 'COACH' && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const data = CoachProfileSchema.parse(body);

    const profile = await prisma.coachProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        fullName: data.fullName,
        bio: data.bio,
        monthlyPrice: data.monthlyPrice,
        experienceYears: data.experienceYears,
        specialties: data.specialties,
        commissionRate: 0.8,
        status: 'APPROVED' // Keep approved since they are already a coach updating settings
      },
      update: {
        fullName: data.fullName,
        bio: data.bio,
        monthlyPrice: data.monthlyPrice,
        experienceYears: data.experienceYears,
        specialties: data.specialties
      }
    });

    return NextResponse.json({ success: true, profile });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
