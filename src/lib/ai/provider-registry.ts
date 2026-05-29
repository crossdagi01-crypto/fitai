/**
 * FitLife AI — AI Provider Registry
 *
 * Defines the common AIProvider interface and a registry of all
 * supported provider implementations. Used by ai-service.ts for
 * fallback-aware generation with unified usage tracking.
 */

import type { AiProvider } from '@prisma/client';

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface GenerationResult<T> {
  data: T;
  usage: TokenUsage;
  provider: AiProvider;
  model: string;
}

export interface TextGenerationResult {
  text: string;
  usage: TokenUsage;
  provider: AiProvider;
  model: string;
}

export interface AIProviderOptions {
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

/**
 * Common interface all AI provider implementations must satisfy.
 */
export interface AIProviderImpl {
  readonly providerId: AiProvider;
  readonly modelName: string;

  /** Generate a JSON-structured response */
  generateJSON<T = unknown>(
    prompt: string,
    options?: AIProviderOptions
  ): Promise<{ data: T; usage: TokenUsage }>;

  /** Generate a plain text response */
  generateText(
    prompt: string,
    options?: AIProviderOptions
  ): Promise<{ text: string; usage: TokenUsage }>;

  /** Verify the provider is reachable (for admin health checks) */
  healthCheck(): Promise<{ ok: boolean; latencyMs: number; error?: string }>;

  /** Estimate cost in USD for given token counts */
  estimateCost(usage: TokenUsage): number;
}

// ─────────────────────────────────────────────────────────
// Registry
// ─────────────────────────────────────────────────────────

const _registry = new Map<AiProvider, AIProviderImpl>();

export function registerProvider(impl: AIProviderImpl): void {
  _registry.set(impl.providerId, impl);
}

export function getProvider(provider: AiProvider): AIProviderImpl | undefined {
  return _registry.get(provider);
}

export function getAllProviders(): AIProviderImpl[] {
  return Array.from(_registry.values());
}

export function getRegisteredProviderIds(): AiProvider[] {
  return Array.from(_registry.keys());
}
