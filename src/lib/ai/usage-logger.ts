/**
 * FitLife AI — AI Usage Logger
 *
 * Records every AI generation call to AiUsageLog for cost tracking,
 * provider analytics, and per-user visibility in the admin panel.
 * Fire-and-forget — never throws, logs errors to console only.
 *
 * Extended with Gemini-specific telemetry:
 * - geminiKeySlot: which pool key was used
 * - geminiModelTier: LITE | FLASH | PRO
 * - systemPromptVersion: hash of the system instruction
 * - systemPromptTokens: tokens consumed by system prompt
 * - retryCount: how many key retries were needed
 */

import { prisma } from '@/lib/prisma';
import type { AiProvider, AiTaskType } from '@prisma/client';
import type { TokenUsage } from './provider-registry';

export interface LogUsageParams {
  userId: string;
  taskType: AiTaskType;
  provider: AiProvider;
  model: string;
  usage: TokenUsage;
  estimatedCost: number;
  success: boolean;
  errorMessage?: string;
  relatedId?: string;

  // ── Gemini-specific telemetry ─────────────────────────
  geminiKeySlot?: number;
  geminiModelTier?: string;
  systemPromptVersion?: string;
  systemPromptTokens?: number;
  retryCount?: number;
}

/**
 * Write an AI usage record to the database.
 * Non-blocking — call without await for fire-and-forget behavior.
 * Failures are silently logged to console, never thrown.
 */
export async function logAiUsage(params: LogUsageParams): Promise<void> {
  try {
    await prisma.aiUsageLog.create({
      data: {
        userId: params.userId,
        taskType: params.taskType,
        provider: params.provider,
        model: params.model,
        promptTokens: params.usage.promptTokens,
        completionTokens: params.usage.completionTokens,
        totalTokens: params.usage.totalTokens,
        estimatedCost: params.estimatedCost,
        success: params.success,
        errorMessage: params.errorMessage ?? null,
        relatedId: params.relatedId ?? null,
        // Gemini telemetry
        geminiKeySlot: params.geminiKeySlot ?? null,
        geminiModelTier: params.geminiModelTier ?? null,
        systemPromptVersion: params.systemPromptVersion ?? null,
        systemPromptTokens: params.systemPromptTokens ?? null,
        retryCount: params.retryCount ?? null
      }
    });
  } catch (err) {
    // Never throw from logger — it's always fire-and-forget
    console.error('[AI_USAGE_LOG_ERROR]', err);
  }
}

/**
 * Helper to compute empty usage (for error cases with no token data).
 */
export const ZERO_USAGE: TokenUsage = {
  promptTokens: 0,
  completionTokens: 0,
  totalTokens: 0
};
