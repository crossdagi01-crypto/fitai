/**
 * POST /api/admin/users/[id]/impersonate
 * Create a 45-minute impersonation session for a user.
 * Requires a reason. Fully audited.
 *
 * DELETE /api/admin/users/[id]/impersonate
 * Revoke an active impersonation session by token.
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import {
  createImpersonationSession,
  revokeImpersonationSession
} from '@/features/admin/api/service';
import { z } from 'zod';

const createSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters').max(500)
});

const revokeSchema = z.object({
  token: z.string().min(1)
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const ipAddress =
      req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? undefined;

    const { token, expiresAt } = await createImpersonationSession(
      session.user.id,
      id,
      parsed.data.reason,
      ipAddress
    );

    const response = NextResponse.json({
      token,
      expiresAt: expiresAt.toISOString(),
      message: `Impersonation session active for 45 minutes. Audit log recorded.`
    });

    response.cookies.set('impersonation_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      expires: expiresAt,
      path: '/'
    });

    return response;
  } catch (err) {
    logger.error('[ADMIN_IMPERSONATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to create impersonation session' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params: _params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const parsed = revokeSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await revokeImpersonationSession(session.user.id, parsed.data.token);
    const response = NextResponse.json({ success: true });
    response.cookies.delete('impersonation_token');
    return response;
  } catch (err) {
    logger.error('[ADMIN_IMPERSONATE_REVOKE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to revoke impersonation session' }, { status: 500 });
  }
}
