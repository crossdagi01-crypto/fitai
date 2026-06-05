/**
 * FitLife AI — Rate Limiting (Upstash Ratelimit)
 *
 * Tiered rate limits by action type.
 * Gracefully bypasses limiting when Redis is not configured.
 *
 * Limits:
 *  - AI Generation:    5 requests / hour  per user (expensive, abuse-prone)
 *  - API General:      120 requests / min  per user
 *  - Auth (login):     10 attempts / 15min per IP  (brute force protection)
 *  - Webhook:          100 events / 10sec  per source (replay protection)
 */

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { NextRequest, NextResponse } from 'next/server';
import { logger } from './logger';

// ─────────────────────────────────────────────────────────
// Redis Client for Rate Limiting
// ─────────────────────────────────────────────────────────

let rl_redis: Redis | null = null;

function getRlRedis(): Redis | null {
  if (rl_redis) return rl_redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  rl_redis = new Redis({ url, token });
  return rl_redis;
}

// ─────────────────────────────────────────────────────────
// Limiter Factory — creates limiters lazily
// ─────────────────────────────────────────────────────────

let _aiLimiter: Ratelimit | null = null;
let _apiLimiter: Ratelimit | null = null;
let _authLimiter: Ratelimit | null = null;
let _webhookLimiter: Ratelimit | null = null;

function getAiLimiter(): Ratelimit | null {
  const redis = getRlRedis();
  if (!redis) return null;
  if (!_aiLimiter) {
    _aiLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, '1 h'),
      prefix: 'rl:ai',
      analytics: true
    });
  }
  return _aiLimiter;
}

function getApiLimiter(): Ratelimit | null {
  const redis = getRlRedis();
  if (!redis) return null;
  if (!_apiLimiter) {
    _apiLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(120, '1 m'),
      prefix: 'rl:api',
      analytics: true
    });
  }
  return _apiLimiter;
}

function getAuthLimiter(): Ratelimit | null {
  const redis = getRlRedis();
  if (!redis) return null;
  if (!_authLimiter) {
    _authLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, '15 m'),
      prefix: 'rl:auth',
      analytics: true
    });
  }
  return _authLimiter;
}

function getWebhookLimiter(): Ratelimit | null {
  const redis = getRlRedis();
  if (!redis) return null;
  if (!_webhookLimiter) {
    _webhookLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(100, '10 s'),
      prefix: 'rl:webhook'
    });
  }
  return _webhookLimiter;
}

// ─────────────────────────────────────────────────────────
// Core Rate Limit Check
// ─────────────────────────────────────────────────────────

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number; // Unix ms timestamp
  retryAfterMs?: number;
}

async function checkLimit(limiter: Ratelimit | null, identifier: string): Promise<RateLimitResult> {
  if (!limiter) {
    // No Redis configured — allow all (dev mode)
    return { allowed: true, remaining: 999, resetAt: Date.now() + 60_000 };
  }

  const result = await limiter.limit(identifier);
  return {
    allowed: result.success,
    remaining: result.remaining,
    resetAt: result.reset,
    retryAfterMs: result.success ? undefined : result.reset - Date.now()
  };
}

// ─────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────

/**
 * Rate limit expensive AI generation endpoints.
 * 5 generations per hour per user.
 */
export async function limitAiGeneration(userId: string): Promise<RateLimitResult> {
  return checkLimit(getAiLimiter(), `user:${userId}`);
}

/**
 * General API rate limiting.
 * 120 requests per minute per user.
 */
export async function limitApi(userId: string): Promise<RateLimitResult> {
  return checkLimit(getApiLimiter(), `user:${userId}`);
}

/**
 * Auth brute force protection.
 * 10 attempts per 15 minutes per IP address.
 */
export async function limitAuth(ip: string): Promise<RateLimitResult> {
  return checkLimit(getAuthLimiter(), `ip:${ip}`);
}

/**
 * Webhook replay protection.
 * 100 events per 10 seconds per source IP.
 */
export async function limitWebhook(sourceIp: string): Promise<RateLimitResult> {
  return checkLimit(getWebhookLimiter(), `src:${sourceIp}`);
}

// ─────────────────────────────────────────────────────────
// Helper: Get Client IP from Next.js Request
// ─────────────────────────────────────────────────────────

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ?? // Cloudflare
    req.headers.get('x-real-ip') ?? // Nginx
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    '127.0.0.1'
  );
}

// ─────────────────────────────────────────────────────────
// Middleware Helper — Returns 429 Response if Rate Limited
// ─────────────────────────────────────────────────────────

/**
 * Check AI rate limit and return a 429 response if exceeded.
 * Returns null if the request is allowed.
 *
 * Usage:
 *   const blocked = await rejectIfAiRateLimited(session.user.id);
 *   if (blocked) return blocked;
 */
export async function rejectIfAiRateLimited(userId: string): Promise<NextResponse | null> {
  try {
    const result = await limitAiGeneration(userId);
    if (!result.allowed) {
      logger.warn('AI rate limit exceeded', { userId, resetAt: result.resetAt });
      return NextResponse.json(
        {
          error: 'Rate limit exceeded. You can generate 5 plans per hour.',
          retryAfterMs: result.retryAfterMs,
          resetAt: new Date(result.resetAt).toISOString()
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil((result.retryAfterMs ?? 60_000) / 1000)),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(result.resetAt)
          }
        }
      );
    }
    return null;
  } catch (err) {
    // Rate limiter failure should never block legitimate requests
    logger.warn('Rate limiter error — allowing request', { userId, error: String(err) });
    return null;
  }
}

/**
 * Check auth rate limit and return a 429 response if exceeded.
 */
export async function rejectIfAuthRateLimited(req: NextRequest): Promise<NextResponse | null> {
  const ip = getClientIp(req);
  try {
    const result = await limitAuth(ip);
    if (!result.allowed) {
      logger.warn('Auth rate limit exceeded', { ip, resetAt: result.resetAt });
      return NextResponse.json(
        {
          error: 'Too many login attempts. Please try again later.',
          retryAfterMs: result.retryAfterMs
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil((result.retryAfterMs ?? 900_000) / 1000))
          }
        }
      );
    }
    return null;
  } catch (err) {
    logger.warn('Auth rate limiter error — allowing request', { ip, error: String(err) });
    return null;
  }
}
