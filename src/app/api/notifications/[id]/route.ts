/**
 * PATCH  /api/notifications/[id] — Update read status of a specific notification
 * DELETE /api/notifications/[id] — Delete a specific notification
 */

import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { markNotificationRead, deleteNotification } from '@/features/admin/api/service';
import { z } from 'zod';
import { logger } from '@/lib/logger';

const patchSchema = z.object({
  status: z.enum(['read', 'unread'])
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    if (parsed.data.status === 'read') {
      const notification = await markNotificationRead(session.user.id, id);
      return NextResponse.json(notification);
    }

    return NextResponse.json(
      { error: 'Updating status to unread is not supported' },
      { status: 400 }
    );
  } catch (err) {
    logger.error('[PATCH_NOTIFICATION_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update notification status' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;

  try {
    await deleteNotification(session.user.id, id);
    return NextResponse.json({ success: true, message: 'Notification deleted successfully' });
  } catch (err) {
    logger.error('[DELETE_NOTIFICATION_ERROR]', err);
    return NextResponse.json({ error: 'Failed to delete notification' }, { status: 500 });
  }
}
