import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getUserFeatureFlags } from '@/lib/feature-flags';

// GET /api/flags — returns all feature flags relevant to the current user
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    // Unauthenticated: return empty map (no 401, to avoid breaking public pages)
    return NextResponse.json({ flags: {} });
  }

  // Fetch the user's subscription plan from DB (not in JWT by default)
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { plan: true }
  });

  const userPlan = (user?.plan ?? 'FREE') as 'FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE';
  const flags = await getUserFeatureFlags(session.user.id, userPlan);

  return NextResponse.json({ flags }, { headers: { 'Cache-Control': 'private, max-age=300' } });
}
