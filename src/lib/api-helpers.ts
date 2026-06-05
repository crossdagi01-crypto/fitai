/**
 * Shared API Route Helpers
 *
 * Centralises auth checks, Zod parsing, rate limiting, and error shapes
 * so every API route uses the same pattern instead of repeating inline guards.
 *
 * Usage:
 *   const user = await requireUser();
 *   const body = await parseJsonBody(req, MySchema);
 *   return jsonError(403, 'Forbidden');
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';

// ─────────────────────────────────────────────────────────────
// Error shape
// ─────────────────────────────────────────────────────────────

export function jsonError(status: number, message: string, details?: unknown) {
  return NextResponse.json({ success: false, error: message, details }, { status });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, ...data }, { status });
}

// ─────────────────────────────────────────────────────────────
// Auth guards — throw NextResponse on failure so routes can
//  `return await requireUser()` in a try/catch or use the
//  pattern: const user = await requireUser() ?? <guard return>
// ─────────────────────────────────────────────────────────────

type AuthedUser = {
  id: string;
  role: string;
  plan: string;
  email?: string | null;
  name?: string | null;
};

/**
 * Require an authenticated user session.
 * Returns the session user or throws a 401 NextResponse.
 */
export async function requireUser(): Promise<AuthedUser> {
  const session = await auth();
  if (!session?.user?.id) {
    throw jsonError(401, 'Authentication required');
  }
  return session.user as AuthedUser;
}

/**
 * Require an admin-role session.
 * Returns the session user or throws 401/403 NextResponse.
 */
export async function requireAdmin(): Promise<AuthedUser> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') {
    throw jsonError(403, 'Admin access required');
  }
  return user;
}

/**
 * Require a partner or admin session.
 */
export async function requirePartnerOrAdmin(): Promise<AuthedUser> {
  const user = await requireUser();
  if (user.role !== 'PARTNER' && user.role !== 'ADMIN') {
    throw jsonError(403, 'Partner or admin access required');
  }
  return user;
}

// ─────────────────────────────────────────────────────────────
// Request parsing
// ─────────────────────────────────────────────────────────────

/**
 * Parse and validate a JSON request body with a Zod schema.
 * Throws a 400 NextResponse on parse/validation failure.
 */
export async function parseJsonBody<T>(req: NextRequest, schema: z.ZodSchema<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw jsonError(400, 'Request body must be valid JSON');
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    throw jsonError(400, 'Validation failed', result.error.flatten());
  }
  return result.data;
}

// ─────────────────────────────────────────────────────────────
// Handler wrapper
// ─────────────────────────────────────────────────────────────

type ApiHandler = (
  req: NextRequest,
  ctx?: { params: Record<string, string> }
) => Promise<NextResponse>;

interface WithApiHandlerOptions {
  /** Log every request at 'info' level. Default: false */
  logRequests?: boolean;
}

/**
 * Wraps an API handler to catch thrown NextResponse objects (from guard helpers)
 * and unexpected errors, returning a consistent JSON error shape.
 *
 * Example:
 *   export const GET = withApiHandler(async (req) => {
 *     const user = await requireUser();
 *     return jsonOk({ userId: user.id });
 *   });
 */
export function withApiHandler(
  handler: ApiHandler,
  options: WithApiHandlerOptions = {}
): ApiHandler {
  return async (req, ctx) => {
    try {
      if (options.logRequests) {
        logger.info(`[API] ${req.method} ${req.nextUrl.pathname}`);
      }
      return await handler(req, ctx);
    } catch (err) {
      // Guard helpers throw NextResponse instances directly
      if (err instanceof NextResponse) {
        return err;
      }
      // Unexpected server error
      logger.error('[API] Unhandled error', {
        method: req.method,
        path: req.nextUrl.pathname,
        error: err instanceof Error ? err.message : String(err)
      });
      return jsonError(500, 'Internal server error');
    }
  };
}
