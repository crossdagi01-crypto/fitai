/**
 * FitLife AI — Anthropic (Claude) Provider Implementation
 *
 * Provides Claude models as an AI provider. Used as a fallback option.
 * Requires ANTHROPIC_API_KEY env variable.
 *
 * Uses the Anthropic Messages API directly via fetch (no SDK needed).
 */

import type { AiProvider } from '@prisma/client';
import {
  type AIProviderImpl,
  type AIProviderOptions,
  type TokenUsage,
  registerProvider
} from '../provider-registry';

const MODEL_NAME = 'claude-3-5-haiku-20241022';
const COST_PER_1K_INPUT = 0.0008; // USD
const COST_PER_1K_OUTPUT = 0.004;

const anthropicProvider: AIProviderImpl = {
  providerId: 'ANTHROPIC' as AiProvider,
  modelName: MODEL_NAME,

  async generateJSON<T>(
    prompt: string,
    options?: AIProviderOptions
  ): Promise<{ data: T; usage: TokenUsage }> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        max_tokens: options?.maxTokens ?? 8192,
        temperature: options?.temperature ?? 0.3,
        system:
          'You are a helpful AI assistant. Always respond with valid JSON only, no markdown or explanation.',
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Anthropic API error ${response.status}: ${err}`);
    }

    const json = (await response.json()) as {
      content: Array<{ type: string; text: string }>;
      usage: { input_tokens: number; output_tokens: number };
    };

    const usage: TokenUsage = {
      promptTokens: json.usage.input_tokens,
      completionTokens: json.usage.output_tokens,
      totalTokens: json.usage.input_tokens + json.usage.output_tokens
    };

    const textContent = json.content.find((c) => c.type === 'text')?.text ?? '{}';
    // Strip markdown code fences if present
    const cleaned = textContent.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
    const data = JSON.parse(cleaned) as T;
    return { data, usage };
  },

  async generateText(
    prompt: string,
    options?: AIProviderOptions
  ): Promise<{ text: string; usage: TokenUsage }> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        max_tokens: options?.maxTokens ?? 4096,
        temperature: options?.temperature ?? 0.7,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Anthropic API error ${response.status}: ${err}`);
    }

    const json = (await response.json()) as {
      content: Array<{ type: string; text: string }>;
      usage: { input_tokens: number; output_tokens: number };
    };

    const usage: TokenUsage = {
      promptTokens: json.usage.input_tokens,
      completionTokens: json.usage.output_tokens,
      totalTokens: json.usage.input_tokens + json.usage.output_tokens
    };

    const text = json.content.find((c) => c.type === 'text')?.text ?? '';
    return { text, usage };
  },

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
    const start = Date.now();
    try {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured');
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: MODEL_NAME,
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Say ok' }]
        })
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

registerProvider(anthropicProvider);
export { anthropicProvider };
