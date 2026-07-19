/**
 * FitLife AI — Prisma Client Singleton
 *
 * Standard PrismaClient using the Supabase transaction pooler (port 6543).
 * DATABASE_URL must include ?pgbouncer=true&connection_limit=10
 *
 * Hot-reload safe: reuses the global instance across Next.js HMR cycles.
 */

import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

// ─────────────────────────────────────────────────────────
// Singleton
// ─────────────────────────────────────────────────────────

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

function createClient(): PrismaClient {
  const client = new PrismaClient({
    log: isDev ? ['error', 'warn'] : ['error']
  });

  logger.info('[Prisma] Client initialised', {
    env: process.env.NODE_ENV,
    host: process.env.DATABASE_URL?.split('@')[1]?.split('/')[0] ?? 'unknown'
  });

  return client;
}

export const prisma: PrismaClient = globalThis.__prisma ?? createClient();

if (!isProd) {
  globalThis.__prisma = prisma;
}

// ─────────────────────────────────────────────────────────
// Graceful Shutdown
// ─────────────────────────────────────────────────────────

if (typeof process !== 'undefined' && isProd) {
  process.on('beforeExit', async () => {
    await prisma.$disconnect();
  });
}
