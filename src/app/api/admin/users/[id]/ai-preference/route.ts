/**
 * POST /api/admin/users/[id]/ai-preference
 * Set per-user AI provider preference and fallback chain.
 *
 * GET /api/admin/users/[id]/ai-preference
 * Get current AI preference for a user.
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { setUserAiPreference } from '@/features/admin/api/service';
import { z } from 'zod';
import type { AiProvider } from '@prisma/client';

const AI_PROVIDERS: AiProvider[] = ['GEMINI', 'OPENAI', 'ANTHROPIC', 'GROK'];

const prefSchema = z.object({
  primaryProvider: z.enum(['GEMINI', 'OPENAI', 'ANTHROPIC', 'GROK']).nullable(),
  fallbackChain: z.array(z.enum(['GEMINI', 'OPENAI', 'ANTHROPIC', 'GROK'])),
  notes: z.string().max(500).optional()
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  const pref = await prisma.userAiPreference.findUnique({
    where: { userId: id }
  });

  return NextResponse.json({
    primaryProvider: pref?.primaryProvider ?? null,
    fallbackChain: pref?.fallbackChain ?? [],
    notes: pref?.notes ?? null,
    updatedByAdminId: pref?.updatedByAdminId ?? null,
    updatedAt: pref?.updatedAt?.toISOString() ?? null
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const parsed = prefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    await setUserAiPreference(session.user.id, id, parsed.data);
    return NextResponse.json({ success: true });
  } catch (err) {
    logger.error('[ADMIN_AI_PREF_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update preference' }, { status: 500 });
  }
}
