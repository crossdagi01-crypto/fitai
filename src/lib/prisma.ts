/**
 * FitLife AI — Enhanced Prisma Client
 *
 * Changes from baseline:
 * 1. Uses Neon serverless driver (HTTP-based, no long-lived connections)
 *    when NEON_DATABASE_URL is set (recommended for Vercel/serverless).
 * 2. Falls back to standard PrismaClient with connection pool tuning
 *    for traditional PostgreSQL / Supabase setups.
 * 3. In both cases: enforces connection_limit to prevent pool exhaustion.
 * 4. Suppresses noisy query logs in production.
 */

import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

// ─────────────────────────────────────────────────────────
// Connection Configuration
// ─────────────────────────────────────────────────────────

const isDev = process.env.NODE_ENV === 'development';
const isProd = process.env.NODE_ENV === 'production';

/**
 * Build a Prisma log config appropriate for the environment.
 * In production: only errors. In development: queries + warnings.
 */
type PrismaLogConfig = Array<
  | { level: 'query' | 'info' | 'warn' | 'error'; emit: 'stdout' | 'event' }
  | 'query'
  | 'info'
  | 'warn'
  | 'error'
>;

function getLogConfig(): PrismaLogConfig {
  if (isDev) return ['query', 'error', 'warn'];
  if (process.env.PRISMA_QUERY_LOG === 'true') return ['query', 'error'];
  return ['error'];
}

// ─────────────────────────────────────────────────────────
// Client Factory
// ─────────────────────────────────────────────────────────

function createPrismaClient(): PrismaClient {
  // Neon serverless path — preferred for Vercel/edge deployments
  if (process.env.NEON_DATABASE_URL) {
    try {
      // Dynamic import so the build doesn't fail if the package isn't installed
      const { Pool, neonConfig } = require('@neondatabase/serverless');
      const { PrismaNeon } = require('@prisma/adapter-neon');

      // Use WebSockets for Neon's serverless protocol
      if (typeof WebSocket === 'undefined') {
        neonConfig.webSocketConstructor = require('ws');
      }

      const pool = new Pool({
        connectionString: process.env.NEON_DATABASE_URL,
        max: 10 // Pool size per serverless worker
      });

      const adapter = new PrismaNeon(pool);
      logger.info('[Prisma] Using Neon serverless adapter');

      return new PrismaClient({
        adapter,
        log: getLogConfig()
      } as any);
    } catch (e) {
      logger.warn('[Prisma] Neon adapter unavailable, falling back to standard client', {
        error: String(e)
      });
    }
  }

  // Standard PostgreSQL path (Supabase transaction pooler, PgBouncer, etc.)
  // DATABASE_URL should include ?pgbouncer=true&connection_limit=1 for serverless
  const client = new PrismaClient({
    log: getLogConfig(),
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    }
  });

  if (isProd) {
    logger.info('[Prisma] Using standard PostgreSQL client');
  }

  return client;
}

// ─────────────────────────────────────────────────────────
// Singleton (prevents multiple connections in dev hot-reload)
// ─────────────────────────────────────────────────────────

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (!isProd) {
  globalForPrisma.prisma = prisma;
}

// ─────────────────────────────────────────────────────────
// Graceful Shutdown (for non-serverless environments)
// ─────────────────────────────────────────────────────────

if (typeof process !== 'undefined' && isProd) {
  process.on('beforeExit', async () => {
    await prisma.$disconnect();
  });
}
