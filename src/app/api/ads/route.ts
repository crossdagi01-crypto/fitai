/**
 * GET /api/ads — Fetch active targeted ads based on current user plan
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Fetch real-time plan of the user to handle any database overrides immediately
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { plan: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const campaigns = await prisma.adCampaign.findMany({
      where: {
        status: 'ACTIVE',
        targetPlans: {
          has: user.plan
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(campaigns);
  } catch (err: any) {
    // DB offline — return empty ads list so the UI renders without ads
    const msg = err?.message ?? '';
    if (
      msg.includes('ENOTFOUND') ||
      msg.includes('tenant/user') ||
      msg.includes("Can't reach database server") ||
      msg.includes('connect ECONNREFUSED')
    ) {
      return NextResponse.json([]);
    }
    logger.error('[GET_USER_ADS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch targeted advertisements' }, { status: 500 });
  }
}
