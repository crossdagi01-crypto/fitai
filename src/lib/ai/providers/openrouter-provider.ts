/**
 * FitLife AI — OpenRouter Provider
 *
 * Uses OpenRouter's OpenAI-compatible API with FREE models for maximum
 * lifetime free AI usage. Falls back gracefully if quota is hit.
 *
 * Free models (as of 2026, no rate limits on free tier):
 *   - google/gemini-2.0-flash-exp:free  (1M ctx, excellent quality)
 *   - deepseek/deepseek-r1:free         (164K ctx, excellent reasoning)
 *   - meta-llama/llama-3.1-8b-instruct:free (131K ctx, fast)
 *   - mistralai/mistral-7b-instruct:free    (32K ctx, reliable)
 *   - qwen/qwen-2-7b-instruct:free          (32K ctx, good)
 *
 * Usage:
 *   - Set OPENROUTER_API_KEY in .env
 *   - Optionally set OPENROUTER_FREE_MODELS (comma-separated, default above)
 *   - The ai-service will try OpenRouter FREE first, then fall back to Gemini
 */

import type { TokenUsage } from '../provider-registry';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface OpenRouterOptions {
  model?: string;
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
  taskType?: string;
  jsonMode?: boolean;
}

export interface OpenRouterResult<T = string> {
  data: T;
  usage: TokenUsage;
  model: string;
  isFreeTier: boolean;
}

// ─── Config ─────────────────────────────────────────────────────────────────

const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

/**
 * Free models in priority order.
 * These are tested working on OpenRouter's free tier as of 2026.
 * We do NOT use json_object response_format since many free models don't support it.
 * Instead we parse JSON from raw content with smart extraction.
 */
const DEFAULT_FREE_MODELS = [
  'google/gemini-2.0-flash-exp:free',
  'google/gemini-flash-1.5-8b:free',
  'meta-llama/llama-3.1-70b-instruct:free',
  'meta-llama/llama-3.1-8b-instruct:free',
  'mistralai/mistral-7b-instruct:free',
  'qwen/qwen-2-7b-instruct:free'
];

function getFreeModels(): string[] {
  const envModels = process.env.OPENROUTER_FREE_MODELS;
  if (envModels)
    return envModels
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
  return DEFAULT_FREE_MODELS;
}

function getApiKey(): string | null {
  return process.env.OPENROUTER_API_KEY ?? null;
}

function isFreeTierModel(model: string): boolean {
  return (
    model.endsWith(':free') ||
    model === 'openrouter/owl-alpha' ||
    model.includes('gemini-2.0-flash-exp') ||
    model.includes('gemini-flash-1.5')
  );
}

// ─── Core API Call ───────────────────────────────────────────────────────────

async function callOpenRouter(
  prompt: string,
  options: OpenRouterOptions & { model: string }
): Promise<{ content: string; usage: TokenUsage; model: string }> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('OPENROUTER_API_KEY not configured');

  const messages = [
    ...(options.systemInstruction
      ? [{ role: 'system' as const, content: options.systemInstruction }]
      : []),
    { role: 'user' as const, content: prompt }
  ];

  const body: Record<string, unknown> = {
    model: options.model,
    messages,
    temperature: options.temperature ?? 0.3,
    max_tokens: options.maxTokens ?? 8192
  };

  // Only enable json_object for models known to support it
  const supportsJsonMode =
    options.model.includes('gemini') ||
    options.model.includes('gpt') ||
    options.model.includes('claude');
  if (options.jsonMode && supportsJsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'https://fitlifeai.app',
      'X-Title': 'FitLife AI'
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000) // 60s timeout
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new OpenRouterError(response.status, errText, options.model);
  }

  const data = await response.json();
  const content: string = data.choices?.[0]?.message?.content ?? '';
  const usage: TokenUsage = {
    promptTokens: data.usage?.prompt_tokens ?? 0,
    completionTokens: data.usage?.completion_tokens ?? 0,
    totalTokens: data.usage?.total_tokens ?? 0
  };

  return { content, usage, model: data.model ?? options.model };
}

// ─── Error Types ─────────────────────────────────────────────────────────────

export class OpenRouterError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly body: string,
    public readonly model: string
  ) {
    super(`OpenRouter error ${statusCode} for model ${model}: ${body.substring(0, 200)}`);
    this.name = 'OpenRouterError';
  }

  isRateLimit(): boolean {
    return this.statusCode === 429;
  }

  isModelUnavailable(): boolean {
    return this.statusCode === 404 || this.statusCode === 422 || this.body.includes('model');
  }
}

export class OpenRouterAllModelsFailedError extends Error {
  constructor(public readonly errors: string[]) {
    super(`All OpenRouter free models failed: ${errors.join('; ')}`);
    this.name = 'OpenRouterAllModelsFailedError';
  }
}

// ─── JSON Generation with Model Rotation ─────────────────────────────────────

/**
 * Generate a JSON response using OpenRouter free models.
 * Rotates through all free models until one succeeds.
 * Throws OpenRouterAllModelsFailedError if all fail.
 */
export async function generateJSONWithOpenRouter<T>(
  prompt: string,
  options?: OpenRouterOptions
): Promise<OpenRouterResult<T>> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not set — skipping OpenRouter');
  }

  const models = options?.model ? [options.model] : getFreeModels();
  const errors: string[] = [];

  for (const model of models) {
    try {
      const {
        content,
        usage,
        model: usedModel
      } = await callOpenRouter(prompt, {
        ...options,
        model,
        jsonMode: true
      });

      // Parse JSON from response
      let data: T;
      try {
        data = JSON.parse(content) as T;
      } catch {
        // Try extracting from markdown code block
        const match = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (match?.[1]) {
          data = JSON.parse(match[1]) as T;
        } else {
          // Last resort: find first { and last }
          const start = content.indexOf('{');
          const end = content.lastIndexOf('}');
          if (start !== -1 && end > start) {
            data = JSON.parse(content.slice(start, end + 1)) as T;
          } else {
            throw new Error(
              `OpenRouter (${model}) returned non-JSON: ${content.substring(0, 200)}`
            );
          }
        }
      }

      console.log(
        `[OpenRouter] ✅ JSON generated via ${usedModel} (${usage.totalTokens} tokens, FREE=${isFreeTierModel(model)})`
      );
      return { data, usage, model: usedModel, isFreeTier: isFreeTierModel(model) };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`[${model}] ${msg}`);

      if (err instanceof OpenRouterError) {
        if (err.isRateLimit()) {
          console.warn(`[OpenRouter] Model ${model} rate-limited, trying next...`);
          continue;
        }
        if (err.isModelUnavailable()) {
          console.warn(`[OpenRouter] Model ${model} unavailable, trying next...`);
          continue;
        }
      }

      // For other errors (JSON parse etc), still try next model
      console.warn(`[OpenRouter] Model ${model} failed: ${msg.substring(0, 100)}, trying next...`);
    }
  }

  throw new OpenRouterAllModelsFailedError(errors);
}

/**
 * Generate plain text using OpenRouter free models.
 */
export async function generateTextWithOpenRouter(
  prompt: string,
  options?: OpenRouterOptions
): Promise<OpenRouterResult<string>> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not set — skipping OpenRouter');
  }

  const models = options?.model ? [options.model] : getFreeModels();
  const errors: string[] = [];

  for (const model of models) {
    try {
      const {
        content,
        usage,
        model: usedModel
      } = await callOpenRouter(prompt, {
        ...options,
        model,
        jsonMode: false
      });

      console.log(`[OpenRouter] ✅ Text generated via ${usedModel} (${usage.totalTokens} tokens)`);
      return { data: content, usage, model: usedModel, isFreeTier: isFreeTierModel(model) };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`[${model}] ${msg}`);

      if (err instanceof OpenRouterError && (err.isRateLimit() || err.isModelUnavailable())) {
        continue;
      }
      console.warn(`[OpenRouter] Model ${model} failed: ${msg.substring(0, 100)}, trying next...`);
    }
  }

  throw new OpenRouterAllModelsFailedError(errors);
}

/**
 * Quick health check — pings OpenRouter with minimal request.
 * Returns true if at least one free model is reachable.
 */
export async function checkOpenRouterHealth(): Promise<{
  ok: boolean;
  model?: string;
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    const result = await generateTextWithOpenRouter('Reply with "ok" only.', {
      model: DEFAULT_FREE_MODELS[0],
      maxTokens: 10,
      temperature: 0
    });
    return { ok: true, model: result.model, latencyMs: Date.now() - start };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : 'Unknown'
    };
  }
}

/**
 * Get all available free models and their status.
 * Useful for admin AI config panel.
 */
export function getAvailableFreeModels(): Array<{
  id: string;
  name: string;
  context: string;
  provider: string;
}> {
  return [
    {
      id: 'openrouter/owl-alpha',
      name: 'OpenRouter Owl Alpha',
      context: '1M tokens',
      provider: 'OpenRouter'
    },
    {
      id: 'nvidia/nemotron-3-super-120b-a12b:free',
      name: 'Nemotron 3 Super 120B (Free)',
      context: '32K tokens',
      provider: 'NVIDIA'
    }
  ];
}
