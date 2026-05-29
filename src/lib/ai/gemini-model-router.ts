/**
 * FitLife AI — Gemini Model Router
 *
 * Selects the optimal Gemini model for each request based on:
 * - Task type base complexity (FLASH for complex JSON, LITE for simple text)
 * - User subscription plan (ELITE → PRO model, FREE → LITE model)
 * - Admin-set per-user override (geminiModelTierOverride)
 * - Output token estimate (auto-upgrade from LITE if response will be large)
 * - Off-peak time window (02:00–06:00 UTC → free tier upgrade)
 *
 * Model Names:
 *   LITE  = gemini-2.0-flash-lite    (fastest, cheapest, good for simple tasks)
 *   FLASH = gemini-2.5-flash-preview-05-20  (default, excellent quality/speed)
 *   PRO   = gemini-2.5-pro-preview-05-06   (best quality, for premium users)
 */

import type { AiTaskType, SubscriptionPlan } from '@prisma/client';

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export type GeminiModelTier = 'LITE' | 'FLASH' | 'PRO';

export interface ModelSelection {
  tier: GeminiModelTier;
  modelName: string;
  reason: string;
}

// ─────────────────────────────────────────────────────────
// Model Names (read from env, fall back to hardcoded defaults)
// ─────────────────────────────────────────────────────────

export const GEMINI_MODELS: Record<GeminiModelTier, string> = {
  LITE: process.env.GEMINI_MODEL_LITE ?? 'gemini-2.0-flash-lite',
  FLASH: process.env.GEMINI_MODEL_FLASH ?? 'gemini-2.0-flash',
  PRO: process.env.GEMINI_MODEL_PRO ?? 'gemini-1.5-pro'
};

// ─────────────────────────────────────────────────────────
// Routing Tables
// ─────────────────────────────────────────────────────────

/**
 * Base tier for each task type.
 * Complex JSON generation needs FLASH reliability.
 * Short text tasks can use LITE for cost savings.
 */
const TASK_BASE_TIER: Record<AiTaskType, GeminiModelTier> = {
  MEAL_PLAN: 'FLASH', // Complex multi-day JSON, ~4k output tokens
  TRAINING_PROGRAM: 'FLASH', // Complex structured JSON, progressive logic
  COACH_CHAT: 'FLASH', // Conversational, needs nuanced persona
  REVIEW_GENERATION: 'LITE', // Short text, 4-6 sentences
  SAFETY_CHECK: 'LITE' // Simple binary decision, fast
};

/**
 * Minimum tier enforced by subscription plan.
 * null = use task base tier (no upgrade).
 */
const PLAN_MIN_TIER: Record<SubscriptionPlan, GeminiModelTier | null> = {
  FREE: null, // Use base tier
  ESSENTIAL: null, // Use base tier
  PRO: 'FLASH', // At minimum FLASH for all tasks
  ELITE: 'PRO' // Always Gemini Pro for best experience
};

/**
 * Token threshold: if estimated output > this, auto-upgrade LITE → FLASH.
 */
const LARGE_OUTPUT_THRESHOLD_TOKENS = 1000;

// ─────────────────────────────────────────────────────────
// Tier Ordering (for max() comparisons)
// ─────────────────────────────────────────────────────────

const TIER_ORDER: Record<GeminiModelTier, number> = { LITE: 0, FLASH: 1, PRO: 2 };

function maxTier(a: GeminiModelTier, b: GeminiModelTier | null): GeminiModelTier {
  if (!b) return a;
  return TIER_ORDER[a] >= TIER_ORDER[b] ? a : b;
}

// ─────────────────────────────────────────────────────────
// Off-Peak Detection
// ─────────────────────────────────────────────────────────

/**
 * Returns true during off-peak hours (02:00–06:00 UTC).
 * Off-peak users get a free tier upgrade as a reward.
 */
function isOffPeak(): boolean {
  const hour = new Date().getUTCHours();
  return hour >= 2 && hour < 6;
}

function upgradeTier(tier: GeminiModelTier): GeminiModelTier {
  if (tier === 'LITE') return 'FLASH';
  if (tier === 'FLASH') return 'PRO';
  return 'PRO';
}

// ─────────────────────────────────────────────────────────
// Main Router
// ─────────────────────────────────────────────────────────

export interface ModelRoutingParams {
  taskType: AiTaskType;
  userPlan: SubscriptionPlan;
  /** Admin-set override — if set, bypasses all other logic */
  modelTierOverride?: string | null;
  /** Rough estimate of expected output tokens (for auto-upgrade) */
  estimatedOutputTokens?: number;
}

/**
 * Select the optimal Gemini model for a given request.
 * Returns the model tier, resolved model name, and a human-readable reason.
 */
export function selectModel(params: ModelRoutingParams): ModelSelection {
  const { taskType, userPlan, modelTierOverride, estimatedOutputTokens } = params;

  // ── Step 1: Admin override ──────────────────────────────
  if (modelTierOverride && modelTierOverride in GEMINI_MODELS) {
    const tier = modelTierOverride as GeminiModelTier;
    return {
      tier,
      modelName: GEMINI_MODELS[tier],
      reason: `admin-override:${tier}`
    };
  }

  // ── Step 2: Base tier from task type ───────────────────
  let tier = TASK_BASE_TIER[taskType];
  let reason = `task-base:${taskType}→${tier}`;

  // ── Step 3: Apply plan minimum tier ────────────────────
  const planMin = PLAN_MIN_TIER[userPlan];
  const upgraded = maxTier(tier, planMin);
  if (upgraded !== tier) {
    reason += ` → plan-upgrade:${userPlan}→${upgraded}`;
    tier = upgraded;
  }

  // ── Step 4: Auto-upgrade for large outputs ─────────────
  if (
    tier === 'LITE' &&
    estimatedOutputTokens &&
    estimatedOutputTokens > LARGE_OUTPUT_THRESHOLD_TOKENS
  ) {
    tier = 'FLASH';
    reason += ` → large-output:${estimatedOutputTokens}tok→FLASH`;
  }

  // ── Step 5: Off-peak bonus (max PRO) ───────────────────
  if (isOffPeak() && tier !== 'PRO') {
    const boosted = upgradeTier(tier);
    reason += ` → off-peak-bonus:${tier}→${boosted}`;
    tier = boosted;
  }

  return {
    tier,
    modelName: GEMINI_MODELS[tier],
    reason
  };
}

/**
 * Get the model name for a specific tier (for direct use).
 */
export function getModelName(tier: GeminiModelTier): string {
  return GEMINI_MODELS[tier];
}
