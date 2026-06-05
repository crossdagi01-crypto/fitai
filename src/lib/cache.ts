/**
 * FitLife AI — Redis Cache Layer (Upstash)
 *
 * Provides a cache-aside pattern with typed helpers.
 * Falls back to direct fetch when Redis is unavailable (dev/local environments).
 *
 * TTL Strategy:
 *  - User profiles:       5 min  (profiles change rarely, high read volume)
 *  - Exercise library:    1 hr   (mostly static data)
 *  - Meal plans:          60 s   (may update after AI generation)
 *  - Admin stats:         30 s   (near-realtime dashboard)
 *  - AI pool status:      30 s   (health check data)
 *  - Rate limit counters: handled by @upstash/ratelimit directly
 */

import { Redis } from '@upstash/redis';
import { logger } from './logger';

// ─────────────────────────────────────────────────────────
// Redis Client — graceful fallback when unconfigured
// ─────────────────────────────────────────────────────────

let redisClient: Redis | null = null;

function getRedis(): Redis | null {
  if (redisClient) return redisClient;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    if (process.env.NODE_ENV === 'production') {
      logger.warn(
        'UPSTASH_REDIS_REST_URL / TOKEN not configured — caching disabled. Set them in .env.local for production.'
      );
    }
    return null;
  }

  redisClient = new Redis({ url, token });
  return redisClient;
}

export { getRedis };

// ─────────────────────────────────────────────────────────
// TTL Constants (seconds)
// ─────────────────────────────────────────────────────────

export const TTL = {
  USER_PROFILE: 300, // 5 minutes
  USER_SESSION: 60, // 1 minute (session-sensitive data)
  EXERCISE_LIBRARY: 3600, // 1 hour
  RECIPE_LIBRARY: 3600, // 1 hour
  MEAL_PLAN: 60, // 1 minute
  TRAINING_PLAN: 120, // 2 minutes
  ADMIN_STATS: 30, // 30 seconds
  AI_POOL_STATUS: 30, // 30 seconds
  GAMIFICATION: 120, // 2 minutes
  NOTIFICATIONS: 15, // 15 seconds (real-time feel)
  LEADERBOARD: 60 // 1 minute
} as const;

// ─────────────────────────────────────────────────────────
// Cache Key Builders
// ─────────────────────────────────────────────────────────

export const CacheKey = {
  userProfile: (userId: string) => `fitlife:user:profile:${userId}`,
  userPlan: (userId: string) => `fitlife:user:plan:${userId}`,
  userXp: (userId: string) => `fitlife:user:xp:${userId}`,
  userNotifications: (userId: string) => `fitlife:user:notifications:${userId}`,
  mealPlan: (userId: string, planId: string) => `fitlife:meal:plan:${userId}:${planId}`,
  latestMealPlan: (userId: string) => `fitlife:meal:latest:${userId}`,
  trainingProgram: (userId: string, programId: string) => `fitlife:training:${userId}:${programId}`,
  activeTrainingSession: (userId: string) => `fitlife:training:active:${userId}`,
  exerciseLibrary: () => `fitlife:exercises:active`,
  recipeLibrary: () => `fitlife:recipes:active`,
  adminStats: () => `fitlife:admin:stats`,
  aiPoolStatus: () => `fitlife:ai:pool:status`,
  leaderboard: () => `fitlife:leaderboard:top100`,
  jobStatus: (jobId: string) => `fitlife:job:${jobId}`
} as const;

// ─────────────────────────────────────────────────────────
// Core Cache-Aside Function
// ─────────────────────────────────────────────────────────

/**
 * Cache-aside pattern: try Redis first, fall back to fetcher, then warm cache.
 * Gracefully bypasses caching if Redis is not configured.
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const redis = getRedis();

  // Cache miss or no Redis — fetch fresh
  if (!redis) {
    return fetcher();
  }

  try {
    const hit = await redis.get<T>(key);
    if (hit !== null && hit !== undefined) {
      return hit;
    }
  } catch (err) {
    // Redis failure should never block the request
    logger.warn('Redis GET failed, proceeding without cache', { key, error: String(err) });
  }

  const fresh = await fetcher();

  // Write-through (fire and forget)
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(fresh));
  } catch (err) {
    logger.warn('Redis SET failed, cache not populated', { key, error: String(err) });
  }

  return fresh;
}

// ─────────────────────────────────────────────────────────
// Cache Invalidation
// ─────────────────────────────────────────────────────────

/**
 * Invalidate a single cache key immediately.
 */
export async function invalidate(key: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.del(key);
  } catch (err) {
    logger.warn('Redis DEL failed', { key, error: String(err) });
  }
}

/**
 * Invalidate all cache keys for a specific user (on profile update, plan gen, etc.)
 */
export async function invalidateUser(userId: string): Promise<void> {
  const redis = getRedis();
  if (!redis) return;

  const keys = [
    CacheKey.userProfile(userId),
    CacheKey.userPlan(userId),
    CacheKey.userXp(userId),
    CacheKey.userNotifications(userId),
    CacheKey.latestMealPlan(userId),
    CacheKey.activeTrainingSession(userId)
  ];

  try {
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    logger.warn('Redis bulk DEL failed', { userId, error: String(err) });
  }
}

// ─────────────────────────────────────────────────────────
// Job Status Store (used by Inngest polling)
// ─────────────────────────────────────────────────────────

export interface JobStatus {
  status: 'queued' | 'processing' | 'done' | 'failed';
  result?: unknown;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export async function setJobStatus(jobId: string, status: JobStatus): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  // Keep job status for 2 hours
  await redis.setex(CacheKey.jobStatus(jobId), 7200, JSON.stringify(status));
}

export async function getJobStatus(jobId: string): Promise<JobStatus | null> {
  const redis = getRedis();
  if (!redis) return null;
  return redis.get<JobStatus>(CacheKey.jobStatus(jobId));
}
