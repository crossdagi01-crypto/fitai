/**
 * FitLife AI — OpenAI Provider Implementation
 *
 * Provides OpenAI GPT models as an AI provider. Used as a fallback
 * when Gemini is unavailable. Requires OPENAI_API_KEY env variable.
 *
 * If the key is not set, the provider registers but always throws,
 * so the fallback chain gracefully skips it.
 */

import type { AiProvider } from '@prisma/client';
import {
  type AIProviderImpl,
  type AIProviderOptions,
  type TokenUsage,
  registerProvider
} from '../provider-registry';

const MODEL_NAME = 'gpt-4o-mini';
const COST_PER_1K_INPUT = 0.00015; // USD
const COST_PER_1K_OUTPUT = 0.0006;

const openaiProvider: AIProviderImpl = {
  providerId: 'OPENAI' as AiProvider,
  modelName: MODEL_NAME,

  async generateJSON<T>(
    prompt: string,
    options?: AIProviderOptions
  ): Promise<{ data: T; usage: TokenUsage }> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        temperature: options?.temperature ?? 0.3,
        max_tokens: options?.maxTokens ?? 8192,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error ${response.status}: ${err}`);
    }

    const json = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
      usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
    };

    const usage: TokenUsage = {
      promptTokens: json.usage.prompt_tokens,
      completionTokens: json.usage.completion_tokens,
      totalTokens: json.usage.total_tokens
    };

    const data = JSON.parse(json.choices[0].message.content) as T;
    return { data, usage };
  },

  async generateText(
    prompt: string,
    options?: AIProviderOptions
  ): Promise<{ text: string; usage: TokenUsage }> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 8192,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error ${response.status}: ${err}`);
    }

    const json = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
      usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
    };

    const usage: TokenUsage = {
      promptTokens: json.usage.prompt_tokens,
      completionTokens: json.usage.completion_tokens,
      totalTokens: json.usage.total_tokens
    };

    return { text: json.choices[0].message.content, usage };
  },

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) throw new Error('OPENAI_API_KEY not configured');
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` }
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { ok: true, latencyMs: Date.now() - start };
    } catch (err) {
      return {
        ok: false,
        latencyMs: Date.now() - start,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  },

  estimateCost(usage: TokenUsage): number {
    const inputCost = (usage.promptTokens / 1000) * COST_PER_1K_INPUT;
    const outputCost = (usage.completionTokens / 1000) * COST_PER_1K_OUTPUT;
    return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000;
  }
};

registerProvider(openaiProvider);
export { openaiProvider };
