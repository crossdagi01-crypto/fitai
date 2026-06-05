/**
 * GET  /api/admin/ai-providers  — list all configs (masked keys)
 * POST /api/admin/ai-providers  — upsert a provider config (plaintext key encrypted before save)
 * POST /api/admin/ai-providers/health  — run health check on all providers
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { getAiProviderConfigs, upsertAiProviderConfig } from '@/features/admin/api/service';
import { checkAllProviders } from '@/lib/ai/ai-service';
import { z } from 'zod';
import type { AiProvider } from '@prisma/client';

const upsertSchema = z.object({
  provider: z.enum(['GEMINI', 'OPENAI', 'ANTHROPIC', 'GROK']),
  apiKey: z.string().optional(), // plaintext — stored encrypted
  modelName: z.string().min(1),
  isActive: z.boolean(),
  priority: z.number().int().min(0),
  costPer1kInputTokens: z.number().min(0),
  costPer1kOutputTokens: z.number().min(0)
});

export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const configs = await getAiProviderConfigs();
    return NextResponse.json(configs);
  } catch (err) {
    logger.error('[ADMIN_AI_PROVIDERS_GET_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch provider configs' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Health check sub-route
  const url = req.nextUrl;
  if (url.pathname.endsWith('/health')) {
    const results = await checkAllProviders();
    return NextResponse.json(results);
  }

  const body = await req.json();
  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await upsertAiProviderConfig(session.user.id, {
      ...parsed.data,
      provider: parsed.data.provider as AiProvider
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error('[ADMIN_AI_PROVIDERS_POST_ERROR]', err);
    return NextResponse.json({ error: 'Failed to save provider config' }, { status: 500 });
  }
}
