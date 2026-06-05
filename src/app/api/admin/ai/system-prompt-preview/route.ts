/**
 * POST /api/admin/ai/system-prompt-preview
 *
 * Admin utility: preview the exact system prompt that will be generated
 * for a specific user and task type. Does NOT call Gemini — purely shows
 * what systemInstruction would be injected.
 *
 * Request body:
 *   { userId: string, taskType: AiTaskType }
 */

import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';
import { buildClientContext } from '@/lib/ai/client-context-builder';
import { buildSystemPrompt } from '@/lib/ai/system-prompt-engine';
import { selectModel } from '@/lib/ai/gemini-model-router';
import { z } from 'zod';
import type { AiTaskType } from '@prisma/client';

const schema = z.object({
  userId: z.string().cuid(),
  taskType: z.enum([
    'MEAL_PLAN',
    'TRAINING_PROGRAM',
    'COACH_CHAT',
    'REVIEW_GENERATION',
    'SAFETY_CHECK'
  ])
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { userId, taskType } = parsed.data;

  try {
    const context = await buildClientContext(userId);
    const promptResult = await buildSystemPrompt({ context, taskType: taskType as AiTaskType });
    const modelSelection = selectModel({
      taskType: taskType as AiTaskType,
      userPlan: context.userPlan,
      modelTierOverride: context.geminiModelTierOverride
    });

    return NextResponse.json({
      userId,
      taskType,
      // Client context snapshot (safe for admin view)
      clientSummary: {
        name: context.userName,
        plan: context.userPlan,
        goal: context.goal,
        experience: context.experience,
        coachId: context.coachId,
        coachName: context.coachName,
        personaStyle: context.personaStyle,
        language: context.responseLanguage,
        verbosity: context.verbosityLevel,
        streak: context.currentStreak,
        bmi: context.bmi,
        bmiCategory: context.bmiCategory,
        hasOverride: Boolean(context.systemPromptOverride),
        fitnessAge: context.fitnessAge
      },
      // Model selection
      modelTier: modelSelection.tier,
      modelName: modelSelection.modelName,
      modelReason: modelSelection.reason,
      // Prompt details
      systemInstruction: promptResult.systemInstruction,
      promptHash: promptResult.promptHash,
      estimatedTokens: promptResult.estimatedTokens,
      activeLayers: promptResult.activeLayers
    });
  } catch (err) {
    logger.error('[SYSTEM_PROMPT_PREVIEW]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate preview' },
      { status: 500 }
    );
  }
}
