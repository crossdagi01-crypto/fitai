import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  // Validate the referral code exists
  const partner = await prisma.partner.findUnique({
    where: { referralCode: code },
    select: { id: true, referralCode: true }
  });

  if (!partner) {
    // Code doesn't exist — redirect to home without setting cookie
    return NextResponse.redirect(new URL('/', _req.url));
  }

  // Redirect to sign-up, setting a referral cookie
  const redirectUrl = new URL('/auth/sign-up', _req.url);
  redirectUrl.searchParams.set('ref', code);

  const response = NextResponse.redirect(redirectUrl);

  // HTTP-only cookie valid for 30 days
  response.cookies.set('referral_code', code, {
    httpOnly: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 30, // 30 days
    sameSite: 'lax'
  });

  return response;
}
