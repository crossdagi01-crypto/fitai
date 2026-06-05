/**
 * GET  /api/admin/ads — Get all ad campaigns (ADMIN only)
 * POST /api/admin/ads — Create a new ad campaign (ADMIN only)
 */

import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getAdCampaigns, createAdCampaign } from '@/features/admin/api/service';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const createAdCampaignSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  targetUrl: z.string().url('Invalid URL format'),
  targetPlans: z.array(z.enum(['FREE', 'ESSENTIAL', 'PRO', 'ELITE'])),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED']).optional()
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const campaigns = await getAdCampaigns();
    return NextResponse.json(campaigns);
  } catch (err) {
    logger.error('[ADMIN_GET_ADS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch ad campaigns' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createAdCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const campaign = await createAdCampaign(session.user.id, {
      title: parsed.data.title,
      description: parsed.data.description || undefined,
      imageUrl: parsed.data.imageUrl || undefined,
      targetUrl: parsed.data.targetUrl,
      targetPlans: parsed.data.targetPlans,
      status: parsed.data.status
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (err) {
    logger.error('[ADMIN_CREATE_AD_ERROR]', err);
    return NextResponse.json({ error: 'Failed to create ad campaign' }, { status: 500 });
  }
}
