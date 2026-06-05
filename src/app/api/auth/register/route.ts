import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { hash } from 'bcryptjs';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { rejectIfAuthRateLimited } from '@/lib/rate-limit';

const RegisterSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8)
});

export async function POST(req: NextRequest) {
  try {
    const rateLimitResponse = await rejectIfAuthRateLimited(req);
    if (rateLimitResponse) return rateLimitResponse;

    const body = await req.json();
    const { name, email, password } = RegisterSchema.parse(body);

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    // Hash password
    const hashed = await hash(password, 12);

    // Determine role and plan based on email
    const isAdminEmail = ['crossdagi@gmail.com', 'crossdagi@gail.com'].includes(
      email.toLowerCase()
    );
    const role = isAdminEmail ? 'ADMIN' : 'CLIENT';
    const plan = isAdminEmail ? 'ELITE' : 'FREE';

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role,
        plan
      }
    });

    // --- Referral tracking ---
    // Read the referral_code cookie set by /ref/[code] route handler
    const referralCode = req.cookies.get('referral_code')?.value;
    if (referralCode) {
      try {
        const partner = await prisma.partner.findUnique({
          where: { referralCode },
          select: { id: true }
        });

        if (partner) {
          await prisma.referral.create({
            data: {
              userId: user.id,
              partnerId: partner.id,
              status: 'PENDING'
            }
          });
        }
      } catch (refErr) {
        // Non-fatal: log and continue even if referral creation fails
        logger.error('[REFERRAL_ERROR]', refErr);
      }
    }

    const response = NextResponse.json(
      { id: user.id, email: user.email, name: user.name },
      { status: 201 }
    );

    // Clear referral cookie after use
    if (referralCode) {
      response.cookies.set('referral_code', '', { maxAge: 0, path: '/' });
    }

    return response;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[REGISTER_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
