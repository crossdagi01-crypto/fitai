import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { submitPartnershipApplication } from '@/lib/partnership-program';
import { z } from 'zod';

const ApplySchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  socialMediaHandles: z
    .object({
      instagram: z.string().optional(),
      tiktok: z.string().optional(),
      youtube: z.string().optional(),
      twitter: z.string().optional(),
      blog: z.string().optional()
    })
    .optional(),
  promotionChannels: z.array(z.string()).min(1),
  audienceDemographics: z.object({
    size: z.number().positive(),
    ageRange: z.string(),
    interests: z.array(z.string()),
    location: z.string()
  }),
  mediaKit: z.string().url().optional(),
  description: z.string().min(50).max(1000)
});

// POST /api/partner/apply - submit partnership application
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = ApplySchema.parse(body);

    const application = await submitPartnershipApplication(session.user.id, data);

    return NextResponse.json({
      success: true,
      applicationId: application.id,
      message: 'Application submitted successfully. We will review it within 3-5 business days.'
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    if (err.message === 'User already has a partner account') {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    logger.error('[PARTNER_APPLY_ERROR]', err);
    return NextResponse.json({ error: 'Failed to submit application' }, { status: 500 });
  }
}

// GET /api/partner/apply - check application status
export async function GET(_req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { prisma } = await import('@/lib/prisma');

    const application = await prisma.partnerApplication.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ application });
  } catch (err) {
    logger.error('[PARTNER_APPLY_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
