import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';
import crypto from 'crypto';

// Streak freeze costs and limits
const STREAK_FREEZE_XP_COST = 200; // XP required to purchase one freeze
const MAX_FREEZE_INVENTORY = 3; // Max freezes a user can hold at once

// POST /api/gamification/streak-freeze/purchase
// Deducts XP and grants one streak freeze item to the user
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    return await prisma.$transaction(async (tx) => {
      // ── Lock user XP row ─────────────────────────────────────────────
      const userXp = await tx.userXp.findUnique({ where: { userId } });

      if (!userXp) {
        return NextResponse.json(
          { error: 'No XP record found. Complete at least one workout first.' },
          { status: 422 }
        );
      }

      if (userXp.xpTotal < STREAK_FREEZE_XP_COST) {
        return NextResponse.json(
          {
            error: `Insufficient XP. Need ${STREAK_FREEZE_XP_COST} XP, you have ${userXp.xpTotal}.`
          },
          { status: 402 }
        );
      }

      // ── Check inventory cap ──────────────────────────────────────────
      const existingFreezes = await tx.redeemedReward.count({
        where: {
          userId,
          rewardType: 'STREAK_FREEZE',
          redeemedAt: null // Not yet used
        }
      });

      if (existingFreezes >= MAX_FREEZE_INVENTORY) {
        return NextResponse.json(
          {
            error: `Maximum ${MAX_FREEZE_INVENTORY} streak freezes allowed in inventory. Use one before buying more.`
          },
          { status: 409 }
        );
      }

      // ── Deduct XP ────────────────────────────────────────────────────
      const updatedXp = await tx.userXp.update({
        where: { userId },
        data: {
          xpTotal: { decrement: STREAK_FREEZE_XP_COST },
          xpCurrent: { decrement: Math.min(userXp.xpCurrent, STREAK_FREEZE_XP_COST) }
        }
      });

      // ── Create freeze item in RedeemedReward ─────────────────────────
      const freeze = await tx.redeemedReward.create({
        data: {
          userId,
          rewardType: 'STREAK_FREEZE',
          xpCost: STREAK_FREEZE_XP_COST,
          code: `FREEZE-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
        }
      });

      logger.info('[STREAK_FREEZE] Purchased', {
        userId,
        xpSpent: STREAK_FREEZE_XP_COST,
        freezeId: freeze.id
      });

      return NextResponse.json({
        success: true,
        freeze,
        remainingXp: updatedXp.xpTotal,
        inventory: existingFreezes + 1
      });
    });
  } catch (err) {
    logger.error('[STREAK_FREEZE_PURCHASE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to purchase streak freeze' }, { status: 500 });
  }
}

// PATCH /api/gamification/streak-freeze/purchase
// Activates (uses) a streak freeze for a missed day, protecting the user's streak
export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    return await prisma.$transaction(async (tx) => {
      // ── Find an unused freeze ─────────────────────────────────────────
      const freeze = await tx.redeemedReward.findFirst({
        where: { userId, rewardType: 'STREAK_FREEZE', redeemedAt: null },
        orderBy: { createdAt: 'asc' }
      });

      if (!freeze) {
        return NextResponse.json(
          { error: 'No streak freeze available. Purchase one from the XP shop.' },
          { status: 404 }
        );
      }

      // ── Mark freeze as used ───────────────────────────────────────────
      await tx.redeemedReward.update({
        where: { id: freeze.id },
        data: { redeemedAt: new Date() }
      });

      // ── Insert a placeholder ProgressLog for yesterday ────────────────
      // This prevents the streak counter from resetting
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(12, 0, 0, 0); // Noon yesterday

      const alreadyHasLog = await tx.progressLog.findFirst({
        where: {
          userId,
          loggedAt: {
            gte: new Date(yesterday.setHours(0, 0, 0, 0)),
            lt: new Date(yesterday.setHours(23, 59, 59, 999))
          }
        }
      });

      if (!alreadyHasLog) {
        await tx.progressLog.create({
          data: {
            userId,
            loggedAt: yesterday,
            notes: `🧊 Streak Freeze activated (code: ${freeze.code}) — rest day protected`,
            energyLevel: 5,
            moodScore: 5
          }
        });
      }

      // ── Refresh streak on UserProfile ─────────────────────────────────
      const profile = await tx.userProfile.findUnique({
        where: { userId },
        select: { currentStreak: true, longestStreak: true }
      });

      if (profile && profile.currentStreak === 0) {
        // Streak was already broken — try to restore by setting it to 1
        await tx.userProfile.update({
          where: { userId },
          data: { currentStreak: 1 }
        });
      }

      logger.info('[STREAK_FREEZE] Activated', { userId, freezeId: freeze.id });

      return NextResponse.json({
        success: true,
        message: 'Streak freeze applied! Your streak is protected.',
        freezeCode: freeze.code
      });
    });
  } catch (err) {
    logger.error('[STREAK_FREEZE_ACTIVATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to activate streak freeze' }, { status: 500 });
  }
}

// GET /api/gamification/streak-freeze/purchase
// Returns the user's current freeze inventory count and XP balance
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;

    const [userXp, inventory] = await Promise.all([
      prisma.userXp.findUnique({ where: { userId }, select: { xpTotal: true } }),
      prisma.redeemedReward.count({
        where: { userId, rewardType: 'STREAK_FREEZE', redeemedAt: null }
      })
    ]);

    return NextResponse.json({
      freezesAvailable: inventory,
      maxFreezes: MAX_FREEZE_INVENTORY,
      xpBalance: userXp?.xpTotal ?? 0,
      freezeCost: STREAK_FREEZE_XP_COST,
      canAfford: (userXp?.xpTotal ?? 0) >= STREAK_FREEZE_XP_COST,
      canBuyMore: inventory < MAX_FREEZE_INVENTORY
    });
  } catch (err) {
    logger.error('[STREAK_FREEZE_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
