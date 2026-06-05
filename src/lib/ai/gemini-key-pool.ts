/**
 * FitLife AI — Gemini Key Pool Manager
 *
 * Manages a pool of Gemini API keys (GEMINI_API_KEY_1…5) with:
 * - Round-robin / least-used / random selection strategies
 * - Per-key 429 rate-limit tracking with exponential backoff
 * - Health scoring (decays on errors, recovers passively over time)
 * - DB-persisted state (GeminiKeyPool table) for cross-restart continuity
 * - Automatic discovery of configured key slots from env on init
 */

import { prisma } from '@/lib/prisma';

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export type PoolStrategy = 'round-robin' | 'least-used' | 'random';

export interface PoolKey {
  slot: number;
  key: string;
  alias: string;
  healthScore: number;
  rateLimitedAt: Date | null;
  rateLimitUntil: Date | null;
  totalRequests: number;
  totalErrors: number;
  lastUsedAt: Date | null;
  isActive: boolean;
}

export interface PoolKeyStatus {
  slot: number;
  alias: string;
  isActive: boolean;
  healthScore: number;
  totalRequests: number;
  totalErrors: number;
  errorRate: number; // 0–1
  isRateLimited: boolean;
  rateLimitUntil: Date | null;
  lastUsedAt: Date | null;
}

export class GeminiPoolExhaustedError extends Error {
  constructor(message = 'All Gemini API keys are exhausted or rate-limited') {
    super(message);
    this.name = 'GeminiPoolExhaustedError';
  }
}

// ─────────────────────────────────────────────────────────
// Health Score Constants
// ─────────────────────────────────────────────────────────

const HEALTH_RECOVERY_ON_SUCCESS = 0.05;
const HEALTH_DECAY_ON_RATE_LIMIT = 0.3;
const HEALTH_DECAY_ON_SERVER_ERR = 0.1;
const HEALTH_DEAD_THRESHOLD = 0.05; // Below this = skip key
const DEFAULT_RATE_LIMIT_MS = 60_000; // 1 min if Retry-After not set
const MAX_KEY_SLOTS = 10;

// ─────────────────────────────────────────────────────────
// GeminiKeyPoolManager
// ─────────────────────────────────────────────────────────

export class GeminiKeyPoolManager {
  private keys: PoolKey[] = [];
  private strategy: PoolStrategy;
  private rrIndex = 0;
  private initialized = false;

  constructor() {
    this.strategy = (process.env.GEMINI_POOL_STRATEGY as PoolStrategy) ?? 'round-robin';
  }

  /**
   * Load all GEMINI_API_KEY_{n} from env, sync with DB.
   * Called once on first selectKey() call.
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const loadedKeys: PoolKey[] = [];

    for (let slot = 1; slot <= MAX_KEY_SLOTS; slot++) {
      const key = process.env[`GEMINI_API_KEY_${slot}`];
      if (!key || key.trim() === '') continue;

      // Upsert DB record for this slot
      const record = await prisma.geminiKeyPool.upsert({
        where: { slot },
        create: {
          slot,
          alias: slot === 1 ? 'Primary' : `Backup-${String.fromCharCode(64 + slot)}`,
          isActive: true,
          healthScore: 1.0
        },
        update: { isActive: true } // Re-activate if it was deactivated
      });

      loadedKeys.push({
        slot,
        key: key.trim(),
        alias: record.alias ?? `Key-${slot}`,
        healthScore: record.healthScore,
        rateLimitedAt: record.rateLimitedAt,
        rateLimitUntil: record.rateLimitUntil,
        totalRequests: record.totalRequests,
        totalErrors: record.totalErrors,
        lastUsedAt: record.lastUsedAt,
        isActive: record.isActive
      });
    }

    if (loadedKeys.length === 0) {
      // Fallback: try legacy single key
      const legacyKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
      if (legacyKey && legacyKey.trim() !== '') {
        console.warn(
          '[GeminiKeyPool] No GEMINI_API_KEY_n vars found. Falling back to GOOGLE_GENERATIVE_AI_API_KEY.'
        );
        const record = await prisma.geminiKeyPool.upsert({
          where: { slot: 1 },
          create: { slot: 1, alias: 'Legacy-Primary', isActive: true, healthScore: 1.0 },
          update: { isActive: true }
        });
        loadedKeys.push({
          slot: 1,
          key: legacyKey.trim(),
          alias: record.alias ?? 'Legacy-Primary',
          healthScore: record.healthScore,
          rateLimitedAt: record.rateLimitedAt,
          rateLimitUntil: record.rateLimitUntil,
          totalRequests: record.totalRequests,
          totalErrors: record.totalErrors,
          lastUsedAt: record.lastUsedAt,
          isActive: record.isActive
        });
      }
    }

    if (loadedKeys.length === 0) {
      throw new Error(
        '[GeminiKeyPool] No Gemini API keys found. Set GEMINI_API_KEY_1 in .env.local'
      );
    }

    this.keys = loadedKeys;
    console.info(
      `[GeminiKeyPool] Initialized with ${this.keys.length} key(s). Strategy: ${this.strategy}`
    );
  }

  /** Total number of key slots loaded */
  get size(): number {
    return this.keys.length;
  }

  // ─────────────────────────────────────────────────────────
  // Key Selection
  // ─────────────────────────────────────────────────────────

  /**
   * Select the next healthy, non-rate-limited key.
   * Throws GeminiPoolExhaustedError if all keys are unavailable.
   */
  async selectKey(): Promise<PoolKey> {
    await this.initialize();

    const now = new Date();

    // Auto-recover expired rate limits or quotas
    for (const k of this.keys) {
      if (k.rateLimitUntil !== null && k.rateLimitUntil <= now) {
        k.rateLimitUntil = null;
        k.rateLimitedAt = null;
        // Restore health score above the dead threshold to make it usable again
        if (k.healthScore < HEALTH_DEAD_THRESHOLD) {
          k.healthScore = HEALTH_DEAD_THRESHOLD + 0.1; // Restore to a usable 0.15
        }
        k.isActive = true; // Re-enable in rotation

        await prisma.geminiKeyPool
          .update({
            where: { slot: k.slot },
            data: {
              rateLimitUntil: null,
              rateLimitedAt: null,
              healthScore: k.healthScore,
              isActive: true
            }
          })
          .catch((err) => {
            console.error(`[GeminiKeyPool] Failed to auto-recover key slot ${k.slot} in DB:`, err);
          });

        console.info(
          `[GeminiKeyPool] Key slot ${k.slot} rate-limit/quota backoff expired. Restored to rotation.`
        );
      }
    }

    // Get all healthy, active candidates
    const candidates = this.keys.filter(
      (k) =>
        k.isActive &&
        k.healthScore >= HEALTH_DEAD_THRESHOLD &&
        (k.rateLimitUntil === null || k.rateLimitUntil <= now)
    );

    if (candidates.length === 0) {
      // Find the soonest rate-limit expiry to help caller decide wait time
      const soonest = this.keys
        .filter((k) => k.rateLimitUntil !== null)
        .toSorted((a, b) => a.rateLimitUntil!.getTime() - b.rateLimitUntil!.getTime())[0];

      throw new GeminiPoolExhaustedError(
        soonest
          ? `All keys rate-limited. Earliest recovery at ${soonest.rateLimitUntil!.toISOString()}`
          : 'All keys are dead (health score too low)'
      );
    }

    let selected: PoolKey;

    switch (this.strategy) {
      case 'least-used':
        selected = candidates.toSorted((a, b) => a.totalRequests - b.totalRequests)[0];
        break;

      case 'random':
        selected = candidates[Math.floor(Math.random() * candidates.length)];
        break;

      case 'round-robin':
      default: {
        // Find the next candidate after rrIndex in circular order
        const slotOrder = candidates.map((k) => k.slot);
        const nextIdx = slotOrder.findIndex(
          (s) => s > this.keys[this.rrIndex % this.keys.length]?.slot
        );
        const candidateIdx = nextIdx >= 0 ? nextIdx : 0;
        selected = candidates[candidateIdx % candidates.length];
        this.rrIndex = (this.rrIndex + 1) % this.keys.length;
        break;
      }
    }

    return selected;
  }

  // ─────────────────────────────────────────────────────────
  // Key State Updates
  // ─────────────────────────────────────────────────────────

  /** Called after a successful generation — recover health slightly */
  async markSuccess(slot: number): Promise<void> {
    const key = this.findKey(slot);
    if (!key) return;

    key.totalRequests++;
    key.healthScore = Math.min(1.0, key.healthScore + HEALTH_RECOVERY_ON_SUCCESS);
    key.lastUsedAt = new Date();

    await prisma.geminiKeyPool.update({
      where: { slot },
      data: {
        totalRequests: { increment: 1 },
        healthScore: key.healthScore,
        lastUsedAt: key.lastUsedAt
      }
    });
  }

  /**
   * Called when a key hits 429 — set backoff, decay health.
   * @param retryAfterMs Retry-After header value in ms (if provided by API)
   */
  async markRateLimited(slot: number, retryAfterMs?: number): Promise<void> {
    const key = this.findKey(slot);
    if (!key) return;

    const backoffMs = retryAfterMs ?? DEFAULT_RATE_LIMIT_MS;
    const rateLimitUntil = new Date(Date.now() + backoffMs);

    key.totalRequests++;
    key.totalErrors++;
    key.healthScore = Math.max(0.0, key.healthScore - HEALTH_DECAY_ON_RATE_LIMIT);
    key.rateLimitedAt = new Date();
    key.rateLimitUntil = rateLimitUntil;

    console.warn(
      `[GeminiKeyPool] Key slot ${slot} rate-limited. Backoff until ${rateLimitUntil.toISOString()}`
    );

    await prisma.geminiKeyPool.update({
      where: { slot },
      data: {
        totalRequests: { increment: 1 },
        totalErrors: { increment: 1 },
        healthScore: key.healthScore,
        rateLimitedAt: key.rateLimitedAt,
        rateLimitUntil
      }
    });
  }

  /**
   * Called for non-rate-limit errors — decay health score by type.
   */
  async markError(
    slot: number,
    errorType: 'rate_limit' | 'quota' | 'auth' | 'server' | 'unknown'
  ): Promise<void> {
    const key = this.findKey(slot);
    if (!key) return;

    key.totalRequests++;
    key.totalErrors++;

    switch (errorType) {
      case 'auth':
        key.healthScore = 0.0; // Key is dead
        key.isActive = false;
        console.error(`[GeminiKeyPool] Key slot ${slot} auth error — marking as dead.`);
        break;
      case 'quota': {
        // Quota errors are temporary (e.g. per-minute or daily). Use backoff rather than marking dead.
        const backoffMs = 15 * 60 * 1000; // 15-minute backoff
        const rateLimitUntil = new Date(Date.now() + backoffMs);
        key.rateLimitedAt = new Date();
        key.rateLimitUntil = rateLimitUntil;
        // Decay health slightly, but keep it above the threshold
        key.healthScore = Math.max(
          HEALTH_DEAD_THRESHOLD + 0.05,
          key.healthScore - HEALTH_DECAY_ON_RATE_LIMIT
        );
        console.warn(
          `[GeminiKeyPool] Key slot ${slot} quota exceeded. Backoff until ${rateLimitUntil.toISOString()}`
        );
        break;
      }
      case 'server':
        key.healthScore = Math.max(0.0, key.healthScore - HEALTH_DECAY_ON_SERVER_ERR);
        break;
      default:
        key.healthScore = Math.max(0.0, key.healthScore - HEALTH_DECAY_ON_SERVER_ERR);
    }

    await prisma.geminiKeyPool.update({
      where: { slot },
      data: {
        totalRequests: { increment: 1 },
        totalErrors: { increment: 1 },
        healthScore: key.healthScore,
        isActive: key.isActive,
        rateLimitedAt: key.rateLimitedAt,
        rateLimitUntil: key.rateLimitUntil
      }
    });
  }

  // ─────────────────────────────────────────────────────────
  // Admin Utilities
  // ─────────────────────────────────────────────────────────

  /** Get pool status for admin dashboard (no raw keys exposed) */
  getPoolStatus(): PoolKeyStatus[] {
    const now = new Date();
    return this.keys.map((k) => ({
      slot: k.slot,
      alias: k.alias,
      isActive: k.isActive,
      healthScore: Math.round(k.healthScore * 100) / 100,
      totalRequests: k.totalRequests,
      totalErrors: k.totalErrors,
      errorRate: k.totalRequests > 0 ? k.totalErrors / k.totalRequests : 0,
      isRateLimited: k.rateLimitUntil !== null && k.rateLimitUntil > now,
      rateLimitUntil: k.rateLimitUntil,
      lastUsedAt: k.lastUsedAt
    }));
  }

  /** Force re-initialize (useful after env changes in tests) */
  reset(): void {
    this.keys = [];
    this.initialized = false;
    this.rrIndex = 0;
  }

  // ─────────────────────────────────────────────────────────
  // Private Helpers
  // ─────────────────────────────────────────────────────────

  private findKey(slot: number): PoolKey | undefined {
    return this.keys.find((k) => k.slot === slot);
  }
}

// ─────────────────────────────────────────────────────────
// Singleton
// ─────────────────────────────────────────────────────────

let _poolInstance: GeminiKeyPoolManager | null = null;

/** Returns the shared GeminiKeyPoolManager singleton */
export function getKeyPool(): GeminiKeyPoolManager {
  if (!_poolInstance) {
    _poolInstance = new GeminiKeyPoolManager();
  }
  return _poolInstance;
}

/** Resets the singleton (for tests) */
export function resetKeyPool(): void {
  _poolInstance?.reset();
  _poolInstance = null;
}
