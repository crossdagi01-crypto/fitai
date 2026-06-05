/**
 * GET  /api/notifications — Fetch active notifications for logged-in user
 * POST /api/notifications — Mark all notifications as read for logged-in user
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { getUserNotifications, markAllNotificationsRead } from '@/features/admin/api/service';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const notifications = await getUserNotifications(session.user.id);
    return NextResponse.json(notifications);
  } catch (err) {
    logger.error('[GET_NOTIFICATIONS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await markAllNotificationsRead(session.user.id);
    return NextResponse.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    logger.error('[MARK_ALL_READ_ERROR]', err);
    return NextResponse.json(
      { error: 'Failed to mark all notifications as read' },
      { status: 500 }
    );
  }
}
