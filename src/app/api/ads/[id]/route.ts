/**
 * POST /api/ads/[id] — Track a view or click event on an advertisement campaign
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { trackAdView, trackAdClick } from '@/features/admin/api/service';
import { z } from 'zod';

const trackSchema = z.object({
  type: z.enum(['view', 'click'])
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    if (parsed.data.type === 'view') {
      const updated = await trackAdView(id);
      return NextResponse.json({ success: true, views: updated.views });
    } else {
      const updated = await trackAdClick(id);
      return NextResponse.json({ success: true, clicks: updated.clicks });
    }
  } catch (err) {
    logger.error('[TRACK_AD_EVENT_ERROR]', err);
    return NextResponse.json({ error: 'Failed to record tracking event' }, { status: 500 });
  }
}
