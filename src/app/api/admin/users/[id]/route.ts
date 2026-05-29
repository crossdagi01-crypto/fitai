/**
 * GET /api/admin/users/[id]
 * 360° deep-view of a single client.
 * Logs the VIEW_CREDENTIALS action if sensitive data is explicitly requested.
 * Admin only.
 */

import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getUserDeepView, logAdminAudit } from '@/features/admin/api/service';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const { searchParams } = req.nextUrl;
  const sensitiveView = searchParams.get('sensitive') === 'true';

  try {
    const user = await getUserDeepView(id);
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Audit sensitive credential views
    if (sensitiveView) {
      void logAdminAudit({
        adminUserId: session.user.id,
        action: 'VIEW_CREDENTIALS',
        targetType: 'User',
        targetId: id,
        ipAddress: req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? undefined,
        userAgent: req.headers.get('user-agent') ?? undefined
      });
    }

    // Strip password hash unless sensitive view is explicitly requested
    const response = sensitiveView
      ? user
      : { ...user, passwordHash: user.passwordHash ? 'bcrypt:[hidden]' : null };

    return NextResponse.json(response);
  } catch (err) {
    console.error('[ADMIN_USER_DETAIL_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch user' }, { status: 500 });
  }
}
