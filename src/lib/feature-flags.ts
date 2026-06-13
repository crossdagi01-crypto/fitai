/**
 * Feature Flag Client Utility (Gap #33)
 *
 * Use this on both the server (in API routes / RSC) and client-side
 * to determine whether a feature is enabled for a given user.
 *
 * Usage (server):
 *   const enabled = await isFeatureEnabled('beta_pose_checker', userId, 'PRO');
 *
 * Usage (client — via SWR/fetch):
 *   const { data } = useSWR('/api/flags?name=beta_pose_checker');
 */

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

type SubscriptionPlan = 'FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE';

/**
 * Check if a feature flag is enabled for the given user context.
 *
 * Rules evaluated in order:
 * 1. Flag must exist and be `enabled = true`
 * 2. If `expiresAt` is set and has passed, flag is disabled
 * 3. If `allowedPlans` is set, the user's plan must be in that list
 * 4. If `rolloutPercent` is set, a deterministic per-user hash decides eligibility
 */
export async function isFeatureEnabled(
  flagName: string,
  userId: string,
  userPlan: SubscriptionPlan = 'FREE'
): Promise<boolean> {
  try {
    const flag = await prisma.featureFlag.findUnique({ where: { name: flagName } });

    if (!flag || !flag.enabled) return false;

    // Expiry check
    if (flag.expiresAt && flag.expiresAt < new Date()) return false;

    // Plan restriction check
    if (flag.allowedPlans) {
      const allowed = flag.allowedPlans.split(',').map((p) => p.trim());
      if (!allowed.includes(userPlan)) return false;
    }

    // Rollout percentage check (deterministic: same user always gets same answer)
    if (flag.rolloutPercent !== null && flag.rolloutPercent !== undefined) {
      const hash = deterministicHash(flagName + userId);
      const bucket = hash % 100;
      if (bucket >= flag.rolloutPercent) return false;
    }

    return true;
  } catch (err) {
    logger.error('[FEATURE_FLAG] isFeatureEnabled check failed', { flagName, err });
    return false; // Fail-closed: unknown errors → feature off
  }
}

/**
 * Returns a map of feature names to their enabled state for the given user.
 * Useful for loading all flags at once on page load.
 */
export async function getUserFeatureFlags(
  userId: string,
  userPlan: SubscriptionPlan = 'FREE'
): Promise<Record<string, boolean>> {
  try {
    const flags = await prisma.featureFlag.findMany({
      where: { enabled: true }
    });

    const result: Record<string, boolean> = {};
    for (const flag of flags) {
      result[flag.name] = await isFeatureEnabled(flag.name, userId, userPlan);
    }
    return result;
  } catch (err) {
    logger.error('[FEATURE_FLAG] getUserFeatureFlags failed', err);
    return {};
  }
}

/**
 * Simple deterministic hash: maps a string to a stable number 0–N.
 * Not cryptographically secure — only used for consistent bucket assignment.
 */
function deterministicHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}
