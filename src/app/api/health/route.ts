import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const runtime = 'edge';

/**
 * GET /api/health
 *
 * Lightweight health check endpoint for:
 * - Docker HEALTHCHECK directives
 * - Load balancer probes
 * - Uptime monitoring services
 *
 * @returns 200 { status: 'ok', ts, db: 'ok' } when healthy
 * @returns 503 { status: 'error', ts, db: 'error' } when DB is unreachable
 */
export async function GET() {
  const ts = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { status: 'ok', ts, db: 'ok', env: process.env.NODE_ENV },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { status: 'error', ts, db: 'error' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
