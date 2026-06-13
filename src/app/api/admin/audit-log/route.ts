import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import crypto from 'crypto';

// ── GET /api/admin/audit-log — Paginated admin audit log viewer ────────────
// ── POST /api/admin/audit-log — Create an impersonation session token ──────

const PAGE_SIZE = 50;

async function requireAdmin(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') return null;
  return session;
}

export async function GET(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = req.nextUrl;
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1'));
  const action = url.searchParams.get('action') ?? undefined;
  const adminId = url.searchParams.get('adminId') ?? undefined;
  const type = url.searchParams.get('type') ?? 'audit'; // 'audit' | 'impersonation'

  try {
    if (type === 'impersonation') {
      // ── Impersonation session log ──────────────────────────────────
      const [sessions, total] = await Promise.all([
        prisma.impersonationSession.findMany({
          where: adminId ? { adminUserId: adminId } : undefined,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * PAGE_SIZE,
          take: PAGE_SIZE
        }),
        prisma.impersonationSession.count({
          where: adminId ? { adminUserId: adminId } : undefined
        })
      ]);

      // Enrich with user names
      const adminIds = [...new Set(sessions.map((s) => s.adminUserId))];
      const targetIds = [...new Set(sessions.map((s) => s.targetUserId))];
      const userMap = new Map<string, string>();
      const users = await prisma.user.findMany({
        where: { id: { in: [...adminIds, ...targetIds] } },
        select: { id: true, name: true, email: true }
      });
      for (const u of users) userMap.set(u.id, u.name ?? u.email ?? u.id);

      return NextResponse.json({
        type: 'impersonation',
        page,
        totalPages: Math.ceil(total / PAGE_SIZE),
        total,
        records: sessions.map((s) => ({
          id: s.id,
          adminName: userMap.get(s.adminUserId) ?? s.adminUserId,
          targetName: userMap.get(s.targetUserId) ?? s.targetUserId,
          reason: s.reason,
          createdAt: s.createdAt,
          expiresAt: s.expiresAt,
          revokedAt: s.revokedAt,
          isActive: !s.revokedAt && s.expiresAt > new Date()
        }))
      });
    }

    // ── Admin audit log ────────────────────────────────────────────────
    const where = {
      ...(action ? { action } : {}),
      ...(adminId ? { adminUserId: adminId } : {})
    };

    const [logs, total] = await Promise.all([
      prisma.adminAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        include: {
          adminUser: { select: { name: true, email: true } }
        }
      }),
      prisma.adminAuditLog.count({ where })
    ]);

    // Unique actions for filter UI
    const actionCounts = await prisma.adminAuditLog.groupBy({
      by: ['action'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 20
    });

    return NextResponse.json({
      type: 'audit',
      page,
      totalPages: Math.ceil(total / PAGE_SIZE),
      total,
      actionFilter: actionCounts.map((a) => ({ action: a.action, count: a._count.id })),
      logs: logs.map((l) => ({
        id: l.id,
        admin: l.adminUser.name ?? l.adminUser.email,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        details: l.details,
        ipAddress: l.ipAddress,
        createdAt: l.createdAt
      }))
    });
  } catch (err) {
    logger.error('[AUDIT_LOG_GET]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/admin/audit-log — Create an impersonation session (Gap #32)
// Body: { targetUserId: string, reason: string, durationMinutes?: number }
export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await req.json();
    const {
      targetUserId,
      reason,
      durationMinutes = 30
    } = body as {
      targetUserId: string;
      reason: string;
      durationMinutes?: number;
    };

    if (!targetUserId || !reason?.trim()) {
      return NextResponse.json({ error: 'targetUserId and reason are required' }, { status: 400 });
    }

    // Prevent impersonating another admin
    const target = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { role: true, name: true, email: true }
    });

    if (!target) {
      return NextResponse.json({ error: 'Target user not found' }, { status: 404 });
    }
    if (target.role === 'ADMIN') {
      return NextResponse.json({ error: 'Cannot impersonate admin accounts' }, { status: 403 });
    }

    const expiresAt = new Date(Date.now() + durationMinutes * 60_000);
    const token = crypto.randomBytes(32).toString('hex');

    const impersonationSession = await prisma.$transaction([
      prisma.impersonationSession.create({
        data: {
          adminUserId: session.user.id,
          targetUserId,
          token,
          expiresAt,
          reason: reason.trim()
        }
      }),
      prisma.adminAuditLog.create({
        data: {
          adminUserId: session.user.id,
          action: 'IMPERSONATE_USER',
          targetType: 'User',
          targetId: targetUserId,
          details: { reason: reason.trim(), durationMinutes, targetEmail: target.email }
        }
      })
    ]);

    logger.warn('[AUDIT_LOG] Impersonation session created', {
      adminId: session.user.id,
      targetUserId,
      reason: reason.trim(),
      sessionId: impersonationSession[0].id
    });

    return NextResponse.json(
      {
        sessionId: impersonationSession[0].id,
        token,
        expiresAt,
        targetUser: { id: targetUserId, name: target.name, email: target.email }
      },
      { status: 201 }
    );
  } catch (err) {
    logger.error('[AUDIT_LOG_POST]', err);
    return NextResponse.json({ error: 'Failed to create impersonation session' }, { status: 500 });
  }
}

// DELETE /api/admin/audit-log?sessionId=<id> — Revoke an active impersonation session
export async function DELETE(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const sessionId = req.nextUrl.searchParams.get('sessionId');
  if (!sessionId) {
    return NextResponse.json({ error: 'sessionId query param required' }, { status: 400 });
  }

  try {
    const record = await prisma.impersonationSession.findUnique({ where: { id: sessionId } });
    if (!record) return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    if (record.revokedAt) {
      return NextResponse.json({ error: 'Session already revoked' }, { status: 409 });
    }

    await prisma.$transaction([
      prisma.impersonationSession.update({
        where: { id: sessionId },
        data: { revokedAt: new Date() }
      }),
      prisma.adminAuditLog.create({
        data: {
          adminUserId: session.user.id,
          action: 'REVOKE_IMPERSONATION',
          targetType: 'ImpersonationSession',
          targetId: sessionId,
          details: { originalAdmin: record.adminUserId, targetUser: record.targetUserId }
        }
      })
    ]);

    return NextResponse.json({ revoked: true });
  } catch (err) {
    logger.error('[AUDIT_LOG_DELETE]', err);
    return NextResponse.json({ error: 'Failed to revoke session' }, { status: 500 });
  }
}
