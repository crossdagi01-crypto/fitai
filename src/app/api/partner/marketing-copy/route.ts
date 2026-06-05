import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateTextWithFallback } from '@/lib/ai/ai-service';
import { rejectIfAiRateLimited } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimitResponse = await rejectIfAiRateLimited(session.user.id);
    if (rateLimitResponse) return rateLimitResponse;

    // Check if user is partner
    const partner = await prisma.partner.findUnique({
      where: { userId: session.user.id }
    });

    if (!partner) {
      return NextResponse.json(
        { error: 'Forbidden: Only partners can generate marketing assets' },
        { status: 403 }
      );
    }

    const { platform = 'instagram', tone = 'motivating', topic = 'general' } = await req.json();

    const referralLink = `${process.env.NEXT_PUBLIC_APP_URL || 'https://fitness.gnexuset.com'}/ref/${partner.referralCode}`;

    const prompt = `You are the marketing assistant for FitLife AI, a premium AI-powered fitness, workout and meal planner app.
Your partner (influencer/affiliate) is generating marketing copy to promote their referral link.

Generate a highly engaging, professional marketing copy for:
- Platform: ${platform}
- Tone: ${tone}
- Main topic/niche focus: ${topic}
- Referral Code to feature: ${partner.referralCode}
- Referral Link to include: ${referralLink}

The copy should highlight the unique features of FitLife AI, such as personalized AI training plan tracking, hyper-customized meal planners with macro rings, gamification levels/streaks, and direct progress sharing.
Include formatting, spacing, and appropriate hashtags suited for the platform.
The response should contain 3 distinct options (Option 1: Hook-heavy, Option 2: Value-focused/educational, Option 3: Short & punchy CTA).
Return ONLY the copy text directly. No conversational intro/outro.`;

    const result = await generateTextWithFallback({
      userId: session.user.id,
      taskType: 'COACH_CHAT',
      prompt
    });

    return NextResponse.json({ copy: result.text });
  } catch (err: any) {
    logger.error('[PARTNER_MARKETING_COPY_ERROR]', err);
    return NextResponse.json(
      { error: err.message || 'Failed to generate marketing copy' },
      { status: 500 }
    );
  }
}
