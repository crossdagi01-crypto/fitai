import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const CoachApplySchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Invalid email address'),
  bio: z.string().min(10, 'Bio must be at least 10 characters'),
  experienceYears: z.number().min(0, 'Experience must be positive'),
  specialties: z.array(z.string()).min(1, 'Select at least one specialty'),
  documentUrl: z
    .string()
    .url('Invalid document URL or file path')
    .or(z.string().min(2, 'Provide document details')),
  detailedInfo: z.string().optional()
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = CoachApplySchema.parse(body);

    const profile = await prisma.coachProfile.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        status: 'PENDING',
        fullName: data.fullName,
        email: data.email,
        bio: data.bio,
        experienceYears: data.experienceYears,
        specialties: data.specialties,
        documentUrl: data.documentUrl,
        detailedInfo: data.detailedInfo || '',
        commissionRate: 0.8
      },
      update: {
        status: 'PENDING',
        fullName: data.fullName,
        email: data.email,
        bio: data.bio,
        experienceYears: data.experienceYears,
        specialties: data.specialties,
        documentUrl: data.documentUrl,
        detailedInfo: data.detailedInfo || ''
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
