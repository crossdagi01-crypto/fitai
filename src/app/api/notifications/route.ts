/**
 * GET  /api/notifications — Fetch active notifications for logged-in user
 * POST /api/notifications — Send notification OR mark all as read
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { getUserNotifications, markAllNotificationsRead } from '@/features/admin/api/service';
import { notificationService } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';

import { dbSafe } from '@/lib/db-safe';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const notifications = await dbSafe(
    () => getUserNotifications(session.user.id),
    [],
    'api/notifications/GET'
  );
  return NextResponse.json(notifications);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);

    // If no body, mark all as read (existing behavior)
    if (!body || body.markAllRead) {
      await markAllNotificationsRead(session.user.id);
      return NextResponse.json({ success: true, message: 'All notifications marked as read' });
    }

    // Send notification via multi-channel service
    const { type, channels, data } = body;

    if (!type || !data) {
      return NextResponse.json({ error: 'Missing type or data' }, { status: 400 });
    }

    const validTypes = [
      'workout_reminder',
      'meal_plan_ready',
      'subscription_receipt',
      'partner_payout',
      'custom'
    ];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: 'Invalid notification type' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { telegramChatId: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const channel = channels || 'both';

    let result;
    switch (type) {
      case 'workout_reminder':
        result = await notificationService.sendWorkoutReminder(session.user.id, {
          telegramChatId: user.telegramChatId ?? undefined,
          email: session.user.email,
          phone: undefined
        });
        break;
      case 'meal_plan_ready':
        result = await notificationService.sendMealPlanReady(session.user.id, {
          telegramChatId: user.telegramChatId ?? undefined,
          email: session.user.email
        });
        break;
      case 'subscription_receipt':
        result = await notificationService.sendSubscriptionReceipt(session.user.id, data);
        break;
      case 'partner_payout':
        result = await notificationService.sendPartnerPayoutNotification(session.user.id, data);
        break;
      case 'custom':
        result = await notificationService.send({
          to: session.user.email,
          subject: data.subject || 'FitLife AI Notification',
          body: data.body || '',
          channel
        });
        break;
      default:
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    logger.info('[API] Notification sent', { userId: session.user.id, type, result });
    return NextResponse.json({ status: 'success', message: 'Notification sent', result });
  } catch (err) {
    logger.error('[API] Notification error:', err);
    return NextResponse.json({ error: 'Failed to send notification' }, { status: 500 });
  }
}

export const runtime = 'nodejs';
