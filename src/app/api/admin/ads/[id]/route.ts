/**
 * PUT    /api/admin/ads/[id] — Update an ad campaign (ADMIN only)
 * DELETE /api/admin/ads/[id] — Delete an ad campaign (ADMIN only)
 */

import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { updateAdCampaign, deleteAdCampaign } from '@/features/admin/api/service';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const updateAdCampaignSchema = z.object({
  title: z.string().min(1, 'Title cannot be empty').optional(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  targetUrl: z.string().url('Invalid URL format').optional(),
  targetPlans: z.array(z.enum(['FREE', 'ESSENTIAL', 'PRO', 'ELITE'])).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'ARCHIVED']).optional()
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = updateAdCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const campaign = await updateAdCampaign(session.user.id, id, {
      title: parsed.data.title,
      description: parsed.data.description === null ? null : parsed.data.description,
      imageUrl: parsed.data.imageUrl === null ? null : parsed.data.imageUrl,
      targetUrl: parsed.data.targetUrl,
      targetPlans: parsed.data.targetPlans,
      status: parsed.data.status
    });

    return NextResponse.json(campaign);
  } catch (err) {
    logger.error('[ADMIN_UPDATE_AD_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update ad campaign' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    await deleteAdCampaign(session.user.id, id);
    return NextResponse.json({ success: true, message: 'Ad campaign deleted successfully' });
  } catch (err) {
    logger.error('[ADMIN_DELETE_AD_ERROR]', err);
    return NextResponse.json({ error: 'Failed to delete ad campaign' }, { status: 500 });
  }
}
