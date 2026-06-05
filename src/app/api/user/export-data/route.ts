/**
 * FitLife AI — GDPR Data Export Endpoint
 *
 * GET /api/user/export-data
 *
 * Returns a complete JSON export of all user data.
 * Required by GDPR Article 20 (Right to Data Portability).
 * Required by CCPA, LGPD, and most international privacy laws.
 *
 * Rate limited to 1 export per 24 hours per user.
 */

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { getRedis } from '@/lib/cache';

export async function GET(_req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  // ── Rate limit: 1 export per 24 hours ──────────────────
  const redis = getRedis();
  const exportKey = `gdpr:export:${userId}`;
  if (redis) {
    const lastExport = await redis.get(exportKey);
    if (lastExport) {
      return NextResponse.json(
        { error: 'You can only export your data once every 24 hours.' },
        { status: 429 }
      );
    }
    await redis.setex(exportKey, 86400, '1'); // 24 hours
  }

  try {
    logger.info('GDPR data export requested', { userId });

    // Fetch all user data in parallel
    const [
      user,
      profile,
      dietary,
      progressLogs,
      mealPlans,
      trainingPrograms,
      exerciseLogs,
      achievements,
      notifications,
      communityPosts,
      dailyCheckIns,
      habitStreaks,
      referral,
      commissions,
      xpTransactions,
      aiUsageLogs
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          emailVerified: true,
          image: true,
          role: true,
          plan: true,
          createdAt: true,
          updatedAt: true
          // Exclude: password (security), walletBalance (sensitive), deletedAt
        }
      }),
      prisma.userProfile.findUnique({ where: { userId } }),
      prisma.dietaryPreference.findUnique({ where: { userId } }),
      prisma.progressLog.findMany({ where: { userId }, orderBy: { loggedAt: 'asc' } }),
      prisma.mealPlan.findMany({
        where: { userId },
        include: { meals: { include: { foods: true } } },
        orderBy: { createdAt: 'asc' }
      }),
      prisma.trainingProgram.findMany({
        where: { userId },
        include: { sessions: { include: { exercises: true, logs: true } } },
        orderBy: { createdAt: 'asc' }
      }),
      prisma.exerciseLog.findMany({ where: { userId }, orderBy: { loggedAt: 'asc' } }),
      prisma.userAchievement.findMany({ where: { userId }, orderBy: { unlockedAt: 'asc' } }),
      prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.communityPost.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.dailyCheckIn.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.habitStreak.findMany({ where: { userId } }),
      prisma.referral.findUnique({ where: { userId } }),
      prisma.commission.findMany({ where: { partner: { userId } } }),
      prisma.xpTransaction.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } }),
      prisma.aiUsageLog.findMany({
        where: { userId },
        select: {
          taskType: true,
          provider: true,
          model: true,
          totalTokens: true,
          estimatedCost: true,
          success: true,
          createdAt: true
          // Exclude: errorMessage (may contain sensitive prompt data)
        },
        orderBy: { createdAt: 'asc' }
      })
    ]);

    const exportData = {
      exportedAt: new Date().toISOString(),
      exportVersion: '1.0',
      subject: 'GDPR Data Export — FitLife AI',
      user,
      profile,
      dietary,
      progressLogs,
      mealPlans,
      trainingPrograms,
      exerciseLogs,
      achievements,
      notifications,
      communityPosts,
      dailyCheckIns,
      habitStreaks,
      referral,
      commissions,
      xpTransactions,
      aiUsageSummary: {
        totalRequests: aiUsageLogs.length,
        totalTokens: aiUsageLogs.reduce((s, l) => s + l.totalTokens, 0),
        estimatedTotalCost: aiUsageLogs.reduce((s, l) => s + l.estimatedCost, 0),
        byProvider: aiUsageLogs.reduce(
          (acc, l) => {
            acc[l.provider] = (acc[l.provider] ?? 0) + 1;
            return acc;
          },
          {} as Record<string, number>
        )
      }
    };

    logger.info('GDPR data export completed', {
      userId,
      recordCount: {
        progressLogs: progressLogs.length,
        mealPlans: mealPlans.length,
        trainingPrograms: trainingPrograms.length
      }
    });

    // Return as downloadable JSON file
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="fitlife-data-export-${new Date().toISOString().split('T')[0]}.json"`,
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (err) {
    logger.error('GDPR export failed', err, { userId });
    return NextResponse.json({ error: 'Data export failed. Please try again.' }, { status: 500 });
  }
}
