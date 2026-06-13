import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

// GET /api/social/matchmaker?limit=10
// Returns top workout buddy suggestions based on shared goal, experience,
// gym, schedule days, and preferred workout time.
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') ?? '10'), 50);

    // ── 1. Load the requesting user's profile ──────────────────────────
    const myProfile = await prisma.userProfile.findUnique({
      where: { userId },
      select: {
        goal: true,
        experience: true,
        trainingDaysPerWeek: true,
        selectedGymId: true,
        preferredWorkoutTime: true
      }
    });

    if (!myProfile) {
      return NextResponse.json(
        { error: 'Complete your profile first to find workout buddies' },
        { status: 422 }
      );
    }

    // ── 2. Fetch already-connected user IDs to exclude ─────────────────
    const existingFriendships = await prisma.friendship.findMany({
      where: {
        OR: [{ userId1: userId }, { userId2: userId }]
      },
      select: { userId1: true, userId2: true }
    });

    const excludedIds = new Set<string>([userId]);
    for (const f of existingFriendships) {
      excludedIds.add(f.userId1);
      excludedIds.add(f.userId2);
    }

    // ── 3. Score-based query via raw SQL ───────────────────────────────
    const goalValue = myProfile.goal ?? 'HEALTHY';
    const expValue = myProfile.experience ?? 'BEGINNER';
    const gymIdValue = myProfile.selectedGymId ?? '';
    const daysValue = myProfile.trainingDaysPerWeek ?? 3;
    const timeValue = myProfile.preferredWorkoutTime ?? '';

    // Build the exclusion list for SQL (parameterized via tagged template)
    const excludedArray = Array.from(excludedIds);

    const candidates = await prisma.$queryRaw<
      Array<{
        userId: string;
        name: string | null;
        image: string | null;
        goal: string | null;
        experience: string | null;
        trainingDaysPerWeek: number | null;
        score: number;
      }>
    >`
      SELECT
        u.id                       AS "userId",
        u.name,
        u.image,
        up.goal,
        up.experience,
        up."trainingDaysPerWeek",
        (
          CASE WHEN up.goal::text = ${goalValue} THEN 40 ELSE 0 END
          + CASE WHEN up.experience::text = ${expValue} THEN 20 ELSE 0 END
          + CASE WHEN up."selectedGymId" = ${gymIdValue} AND ${gymIdValue} <> '' THEN 30 ELSE 0 END
          + CASE
              WHEN ABS(COALESCE(up."trainingDaysPerWeek", 0) - ${daysValue}) <= 1 THEN 15
              WHEN ABS(COALESCE(up."trainingDaysPerWeek", 0) - ${daysValue}) <= 2 THEN 7
              ELSE 0
            END
          + CASE
              WHEN ${timeValue} <> '' AND up."preferredWorkoutTime" = ${timeValue} THEN 15
              ELSE 0
            END
        ) AS score
      FROM "UserProfile" up
      JOIN "User" u ON u.id = up."userId"
      WHERE
        up."userId" != ALL(${excludedArray})
        AND u."deletedAt" IS NULL
        AND u.role = 'CLIENT'
      ORDER BY score DESC
      LIMIT ${limit}
    `;

    // ── 4. Shape response ──────────────────────────────────────────────
    const matches = candidates.map((c) => ({
      userId: c.userId,
      name: c.name,
      image: c.image,
      goal: c.goal,
      experience: c.experience,
      trainingDaysPerWeek: c.trainingDaysPerWeek,
      matchScore: Number(c.score),
      compatibilityLabel: getCompatibilityLabel(Number(c.score))
    }));

    return NextResponse.json({
      matches,
      basedOn: {
        goal: myProfile.goal,
        experience: myProfile.experience,
        trainingDays: myProfile.trainingDaysPerWeek
      }
    });
  } catch (err) {
    logger.error('[MATCHMAKER_ERROR]', err);
    return NextResponse.json({ error: 'Failed to find workout buddy matches' }, { status: 500 });
  }
}

function getCompatibilityLabel(score: number): string {
  if (score >= 100) return 'Perfect Match';
  if (score >= 70) return 'Great Match';
  if (score >= 40) return 'Good Match';
  if (score >= 20) return 'Possible Match';
  return 'Suggested';
}
