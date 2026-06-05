/**
 * GET  /api/admin/ai/gemini-keys        — list all OpenRouter models + health + usage stats (no raw keys)
 * POST /api/admin/ai/gemini-keys/test   — ping a specific model
 * PATCH /api/admin/ai/gemini-keys       — update slot configurations (kept for API compatibility)
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import {
  getAvailableFreeModels,
  generateTextWithOpenRouter
} from '@/lib/ai/providers/openrouter-provider';

// ─────────────────────────────────────────────────────────
// Auth guard helper
// ─────────────────────────────────────────────────────────

async function requireAdmin(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { session };
}

// ─────────────────────────────────────────────────────────
// GET — List all OpenRouter models and real usage stats
// ─────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  try {
    const models = getAvailableFreeModels();
    const apiKeySet = Boolean(process.env.OPENROUTER_API_KEY);

    // Fetch real-world usage statistics from database
    const usageLogs = await prisma.aiUsageLog.groupBy({
      by: ['model', 'success'],
      _count: { _all: true }
    });

    const enrichedSlots = models.map((m, index) => {
      const slot = index + 1;

      // Calculate requests and errors for this model from real logs
      const modelLogs = usageLogs.filter((l) => l.model === m.id);
      const totalRequests = modelLogs.reduce((acc, curr) => acc + curr._count._all, 0);
      const totalErrors = modelLogs
        .filter((l) => !l.success)
        .reduce((acc, curr) => acc + curr._count._all, 0);
      const errorRate = totalRequests > 0 ? totalErrors / totalRequests : 0;

      return {
        slot,
        alias: m.name,
        isActive: true,
        healthScore: errorRate > 0.5 ? 0.3 : errorRate > 0.2 ? 0.7 : 1.0,
        totalRequests,
        totalErrors,
        errorRate,
        isRateLimited: false,
        rateLimitUntil: null,
        lastUsedAt: new Date().toISOString(),
        keyConfigured: apiKeySet,
        dbId: m.id
      };
    });

    return NextResponse.json({
      slots: enrichedSlots,
      strategy: 'Dynamic Rotation Pool',
      models: {
        FLASH: 'openrouter/owl-alpha',
        PRO: 'nvidia/nemotron-3-super-120b-a12b:free'
      },
      totalKeys: models.length,
      healthyKeys: enrichedSlots.filter((k) => k.healthScore > 0.5).length
    });
  } catch (err) {
    logger.error('[OPENROUTER_ADMIN_STATS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to load OpenRouter status' }, { status: 500 });
  }
}

// ─────────────────────────────────────────────────────────
// POST — Test a specific OpenRouter model connection
// ─────────────────────────────────────────────────────────

const testSchema = z.object({
  slot: z.number().int().min(1).max(10)
});

export async function POST(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;

  const body = await req.json();
  const parsed = testSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { slot } = parsed.data;
  const models = getAvailableFreeModels();
  const modelToTest = models[slot - 1];

  if (!modelToTest) {
    return NextResponse.json({ error: 'Model slot not found' }, { status: 404 });
  }

  const start = Date.now();
  try {
    const response = await generateTextWithOpenRouter('Reply with "ok" in one word.', {
      model: modelToTest.id,
      maxTokens: 5,
      temperature: 0.1
    });

    const latencyMs = Date.now() - start;
    return NextResponse.json({ slot, ok: true, latencyMs });
  } catch (err) {
    const latencyMs = Date.now() - start;
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ slot, ok: false, latencyMs, error: message });
  }
}

// ─────────────────────────────────────────────────────────
// PATCH — Kept as a no-op placeholder for client compatibility
// ─────────────────────────────────────────────────────────

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin(req);
  if (guard.error) return guard.error;
  return NextResponse.json({ success: true });
}
