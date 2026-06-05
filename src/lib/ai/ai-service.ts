/**
 * FitLife AI — AI Service (OpenRouter FREE → Gemini Multi-Key Pool Fallback)
 *
 * Priority Chain:
 *   1. OpenRouter FREE models (owl-alpha, nemotron, etc.) — $0 cost
 *   2. Gemini multi-key pool (7 keys, auto-rotate) — always reliable fallback
 *
 * All generators MUST use generateJSONWithFallback / generateTextWithFallback.
 */

import type { AiProvider, AiTaskType } from '@prisma/client';
import { type GenerationResult, type TextGenerationResult } from './provider-registry';
import { logAiUsage, ZERO_USAGE } from './usage-logger';
import { buildClientContext } from './client-context-builder';
import { buildSystemPrompt } from './system-prompt-engine';
import {
  generateJSONWithOpenRouter,
  generateTextWithOpenRouter,
  OpenRouterAllModelsFailedError,
  checkOpenRouterHealth
} from './providers/openrouter-provider';
import { geminiProvider } from './providers/gemini-provider';
import { GEMINI_MODELS } from './gemini-model-router';

// ─────────────────────────────────────────────────────────
// Generation Options
// ─────────────────────────────────────────────────────────

export interface GenerateOptions {
  temperature?: number;
  maxTokens?: number;
  relatedId?: string;
  skipSystemPrompt?: boolean;
  systemPromptOverride?: string;
}

// ─────────────────────────────────────────────────────────
// Shared: Build System Prompt
// ─────────────────────────────────────────────────────────

async function resolveSystemPrompt(
  userId: string,
  taskType: AiTaskType,
  options?: GenerateOptions
): Promise<{ systemInstruction?: string; promptHash?: string; estimatedTokens?: number }> {
  if (options?.skipSystemPrompt) return {};

  const context = await buildClientContext(userId);
  if (options?.systemPromptOverride) {
    context.systemPromptOverride = options.systemPromptOverride;
  }

  const promptResult = await buildSystemPrompt({ context, taskType });
  return {
    systemInstruction: promptResult.systemInstruction,
    promptHash: promptResult.promptHash,
    estimatedTokens: promptResult.estimatedTokens
  };
}

// ─────────────────────────────────────────────────────────
// Gemini Direct JSON Generation (fallback layer)
// ─────────────────────────────────────────────────────────

async function generateJSONWithGemini<T>(
  prompt: string,
  systemInstruction: string | undefined,
  taskType: AiTaskType,
  options?: GenerateOptions
): Promise<{ data: T; usage: any; model: string }> {
  const result = await geminiProvider.generateJSONEnhanced<T>(prompt, {
    systemInstruction,
    temperature: options?.temperature ?? 0.3,
    maxTokens: options?.maxTokens ?? 8192,
    taskType,
    modelName: GEMINI_MODELS.FLASH
  });
  return {
    data: result.data,
    usage: result.usage,
    model: result.meta.modelUsed
  };
}

async function generateTextWithGemini(
  prompt: string,
  systemInstruction: string | undefined,
  taskType: AiTaskType,
  options?: GenerateOptions
): Promise<{ text: string; usage: any; model: string }> {
  const result = await geminiProvider.generateTextEnhanced(prompt, {
    systemInstruction,
    temperature: options?.temperature ?? 0.7,
    maxTokens: options?.maxTokens ?? 4096,
    taskType,
    modelName: GEMINI_MODELS.FLASH
  });
  return {
    text: result.text,
    usage: result.usage,
    model: result.meta.modelUsed
  };
}

// ─────────────────────────────────────────────────────────
// Core: Generate JSON — OpenRouter FREE → Gemini Fallback
// ─────────────────────────────────────────────────────────

export async function generateJSONWithFallback<T>(
  params: {
    userId: string;
    taskType: AiTaskType;
    prompt: string;
  },
  options?: GenerateOptions
): Promise<GenerationResult<T>> {
  const { systemInstruction, promptHash, estimatedTokens } = await resolveSystemPrompt(
    params.userId,
    params.taskType,
    options
  );

  let lastError: string | undefined;

  // ── Layer 1: OpenRouter FREE ──────────────────────────
  if (process.env.OPENROUTER_API_KEY) {
    try {
      const orResult = await generateJSONWithOpenRouter<T>(params.prompt, {
        systemInstruction,
        temperature: options?.temperature,
        maxTokens: options?.maxTokens ?? 8192,
        taskType: params.taskType
      });

      void logAiUsage({
        userId: params.userId,
        taskType: params.taskType,
        // ✅ FIX: Was incorrectly logged as 'GEMINI' — now correctly OPENROUTER
        provider: 'OPENROUTER' as AiProvider,
        model: orResult.model,
        usage: orResult.usage,
        estimatedCost: 0,
        success: true,
        relatedId: options?.relatedId,
        geminiModelTier: 'FLASH',
        systemPromptVersion: promptHash,
        systemPromptTokens: estimatedTokens,
        retryCount: 0
      });

      console.log(`[AI_SERVICE] ✅ OpenRouter JSON: ${orResult.model}`);
      return {
        data: orResult.data,
        usage: orResult.usage,
        provider: 'OPENROUTER' as AiProvider,
        model: orResult.model
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(
        `[AI_SERVICE] OpenRouter failed for ${params.taskType}, falling back to Gemini: ${lastError.substring(0, 120)}`
      );
    }
  }

  // ── Layer 2: Gemini Multi-Key Pool ───────────────────
  try {
    console.log(`[AI_SERVICE] 🔄 Using Gemini pool for ${params.taskType}...`);
    const gemResult = await generateJSONWithGemini<T>(
      params.prompt,
      systemInstruction,
      params.taskType,
      options
    );

    void logAiUsage({
      userId: params.userId,
      taskType: params.taskType,
      provider: 'GEMINI' as AiProvider,
      model: gemResult.model,
      usage: gemResult.usage,
      estimatedCost: 0,
      success: true,
      relatedId: options?.relatedId,
      geminiModelTier: 'FLASH',
      systemPromptVersion: promptHash,
      systemPromptTokens: estimatedTokens,
      retryCount: 1
    });

    console.log(`[AI_SERVICE] ✅ Gemini JSON: ${gemResult.model}`);
    return {
      data: gemResult.data,
      usage: gemResult.usage,
      provider: 'GEMINI' as AiProvider,
      model: gemResult.model
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[AI_SERVICE] Gemini also failed for ${params.taskType}: ${msg}`);

    void logAiUsage({
      userId: params.userId,
      taskType: params.taskType,
      provider: 'GEMINI' as AiProvider,
      model: 'all-failed',
      usage: ZERO_USAGE,
      estimatedCost: 0,
      success: false,
      errorMessage: `OpenRouter: ${lastError} | Gemini: ${msg}`,
      relatedId: options?.relatedId,
      geminiModelTier: 'FLASH'
    });

    throw new Error(
      `AI generation failed. OpenRouter: ${lastError ?? 'skipped'} | Gemini: ${msg}`,
      { cause: err }
    );
  }
}

// ─────────────────────────────────────────────────────────
// Core: Generate Text — OpenRouter FREE → Gemini Fallback
// ─────────────────────────────────────────────────────────

export async function generateTextWithFallback(
  params: {
    userId: string;
    taskType: AiTaskType;
    prompt: string;
  },
  options?: GenerateOptions
): Promise<TextGenerationResult> {
  const { systemInstruction, promptHash, estimatedTokens } = await resolveSystemPrompt(
    params.userId,
    params.taskType,
    options
  );

  let lastError: string | undefined;

  // ── Layer 1: OpenRouter FREE ──────────────────────────
  if (process.env.OPENROUTER_API_KEY) {
    try {
      const orResult = await generateTextWithOpenRouter(params.prompt, {
        systemInstruction,
        temperature: options?.temperature,
        maxTokens: options?.maxTokens ?? 4096,
        taskType: params.taskType
      });

      void logAiUsage({
        userId: params.userId,
        taskType: params.taskType,
        // ✅ FIX: Was incorrectly logged as 'GEMINI' — now correctly OPENROUTER
        provider: 'OPENROUTER' as AiProvider,
        model: orResult.model,
        usage: orResult.usage,
        estimatedCost: 0,
        success: true,
        relatedId: options?.relatedId,
        geminiModelTier: 'FLASH',
        systemPromptVersion: promptHash,
        systemPromptTokens: estimatedTokens,
        retryCount: 0
      });

      console.log(`[AI_SERVICE] ✅ OpenRouter Text: ${orResult.model}`);
      return {
        text: orResult.data,
        usage: orResult.usage,
        provider: 'OPENROUTER' as AiProvider,
        model: orResult.model
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(
        `[AI_SERVICE] OpenRouter text failed, falling back to Gemini: ${lastError.substring(0, 120)}`
      );
    }
  }

  // ── Layer 2: Gemini Multi-Key Pool ───────────────────
  try {
    const gemResult = await generateTextWithGemini(
      params.prompt,
      systemInstruction,
      params.taskType,
      options
    );

    void logAiUsage({
      userId: params.userId,
      taskType: params.taskType,
      provider: 'GEMINI' as AiProvider,
      model: gemResult.model,
      usage: gemResult.usage,
      estimatedCost: 0,
      success: true,
      relatedId: options?.relatedId,
      geminiModelTier: 'FLASH',
      systemPromptVersion: promptHash,
      systemPromptTokens: estimatedTokens,
      retryCount: 1
    });

    console.log(`[AI_SERVICE] ✅ Gemini Text: ${gemResult.model}`);
    return {
      text: gemResult.text,
      usage: gemResult.usage,
      provider: 'GEMINI' as AiProvider,
      model: gemResult.model
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[AI_SERVICE] All providers failed for text generation: ${msg}`);
    throw new Error(
      `Text generation failed. OpenRouter: ${lastError ?? 'skipped'} | Gemini: ${msg}`,
      { cause: err }
    );
  }
}

// ─────────────────────────────────────────────────────────
// Health Check
// ─────────────────────────────────────────────────────────

export async function checkAllProviders(): Promise<
  Array<{ provider: AiProvider; model: string; ok: boolean; latencyMs: number; error?: string }>
> {
  const results: Array<{
    provider: AiProvider;
    model: string;
    ok: boolean;
    latencyMs: number;
    error?: string;
  }> = [];

  // Check OpenRouter
  const orResult = await checkOpenRouterHealth();
  results.push({
    provider: 'OPENROUTER' as AiProvider,
    model: orResult.model || 'OpenRouter (rotation pool)',
    ok: orResult.ok,
    latencyMs: orResult.latencyMs,
    error: orResult.error
  });

  // Check Gemini
  const gemStart = Date.now();
  try {
    const gemHealth = await geminiProvider.healthCheck();
    results.push({
      provider: 'GEMINI' as AiProvider,
      model: GEMINI_MODELS.FLASH,
      ok: gemHealth.ok,
      latencyMs: gemHealth.latencyMs,
      error: gemHealth.error
    });
  } catch (err) {
    results.push({
      provider: 'GEMINI' as AiProvider,
      model: GEMINI_MODELS.FLASH,
      ok: false,
      latencyMs: Date.now() - gemStart,
      error: err instanceof Error ? err.message : 'Unknown'
    });
  }

  return results;
}

/**
 * @deprecated Kept for backward compat.
 */
export async function resolveProviderChain(_userId: string): Promise<AiProvider[]> {
  return ['GEMINI' as AiProvider];
}
