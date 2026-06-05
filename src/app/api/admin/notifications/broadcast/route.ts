/**
 * POST /api/admin/notifications/broadcast — Broadcast a notification (ADMIN only)
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { broadcastNotification } from '@/features/admin/api/service';
import { z } from 'zod';

const broadcastSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  body: z.string().min(1, 'Body is required'),
  category: z.enum(['STREAK', 'WORKOUT', 'DIET', 'BILLING', 'SYSTEM', 'ALERT', 'PROMOTION']),
  targetGroup: z.enum(['ALL', 'PLAN', 'USER']),
  targetPlan: z.enum(['FREE', 'ESSENTIAL', 'PRO', 'ELITE']).optional(),
  targetEmail: z.string().optional(),
  actions: z
    .array(
      z.object({
        label: z.string(),
        url: z.string(),
        primary: z.boolean().optional()
      })
    )
    .optional()
    .nullable()
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = broadcastSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    if (parsed.data.targetGroup === 'PLAN' && !parsed.data.targetPlan) {
      return NextResponse.json(
        { error: { fieldErrors: { targetPlan: ['Plan is required when target group is PLAN'] } } },
        { status: 400 }
      );
    }

    if (parsed.data.targetGroup === 'USER' && !parsed.data.targetEmail) {
      return NextResponse.json(
        {
          error: { fieldErrors: { targetEmail: ['Email is required when target group is USER'] } }
        },
        { status: 400 }
      );
    }

    const result = await broadcastNotification(session.user.id, {
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category,
      targetGroup: parsed.data.targetGroup,
      targetPlan: parsed.data.targetPlan,
      targetEmail: parsed.data.targetEmail,
      actions: parsed.data.actions || undefined
    });

    return NextResponse.json({
      success: true,
      message: `Alert broadcasted successfully to ${result.recipientCount} user(s).`,
      recipientCount: result.recipientCount
    });
  } catch (err) {
    logger.error('[ADMIN_BROADCAST_NOTIFICATION_ERROR]', err);
    const message = err instanceof Error ? err.message : 'Failed to broadcast notification';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
