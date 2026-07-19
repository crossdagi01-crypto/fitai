import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { randomBytes } from 'crypto';
import { logger } from '@/lib/logger';

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key || key === 'your_resend_api_key_here') {
    return null;
  }
  try {
    const { Resend } = require('resend');
    return new Resend(key);
  } catch {
    return null;
  }
}

const ForgotPasswordSchema = z.object({
  email: z.string().email()
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email } = ForgotPasswordSchema.parse(body);

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { email }
    });

    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json(
        { message: 'If an account exists for this email, we have sent a password reset link.' },
        { status: 200 }
      );
    }

    // Generate reset token (32 bytes = 256 bits of entropy)
    const token = randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store token in VerificationToken table
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires
      }
    });

    // Generate reset link
    const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || 'https://fitness.gnexuset.com'}/auth/reset-password?token=${token}&email=${encodeURIComponent(email)}`;

    // Send email
    const resend = getResend();
    if (resend) {
      const emailFrom = process.env.EMAIL_FROM || 'noreply@fitness.gnexuset.com';
      await resend.emails.send({
        from: emailFrom,
        to: email,
        subject: 'Reset Your FitLife AI Password',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Reset Your Password</h2>
            <p>We received a request to reset your password. Click the link below to set a new password.</p>
            <p style="margin-top: 20px;">
              <a href="${resetLink}" style="background-color: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                Reset Password
              </a>
            </p>
            <p style="margin-top: 20px; font-size: 12px; color: #666;">
              This link expires in 24 hours. If you didn't request a password reset, please ignore this email.
            </p>
            <p style="font-size: 12px; color: #999; margin-top: 30px;">
              Or copy and paste this link in your browser:
              <br />
              <code style="background-color: #f3f4f6; padding: 5px; border-radius: 3px;">${resetLink}</code>
            </p>
          </div>
        `
      });
    }

    return NextResponse.json(
      { message: 'If an account exists for this email, we have sent a password reset link.' },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[FORGOT_PASSWORD_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
