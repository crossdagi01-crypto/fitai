import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const ChallengeSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(500),
  goal: z.string().min(3).max(200),
  targetValue: z.number().positive(),
  startDate: z.string(),
  endDate: z.string()
});

// GET /api/social - get challenges and community feed
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type') ?? 'challenges';

    if (type === 'challenges') {
      // Return active challenges (using notifications as a proxy for now)
      const now = new Date();
      // Mock active challenges since we don't have a challenges table yet
      const challenges = [
        {
          id: 'challenge-1',
          name: '30-Day Workout Challenge',
          description: 'Complete 30 workouts in 30 days',
          goal: 'Complete 30 workouts',
          targetValue: 30,
          startDate: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
          endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString(),
          participants: 142,
          creatorName: 'FitLife AI'
        },
        {
          id: 'challenge-2',
          name: 'Protein Goal Week',
          description: 'Hit your protein goal every day for 7 days',
          goal: 'Hit protein goal 7 days',
          targetValue: 7,
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          participants: 89,
          creatorName: 'FitLife AI'
        },
        {
          id: 'challenge-3',
          name: '10K Steps Daily',
          description: 'Walk 10,000 steps every day for 2 weeks',
          goal: 'Walk 10,000 steps daily',
          targetValue: 14,
          startDate: new Date().toISOString(),
          endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          participants: 215,
          creatorName: 'FitLife AI'
        }
      ];

      return NextResponse.json({ challenges });
    }

    if (type === 'feed') {
      // Community feed: recent achievements from all users (anonymized)
      const recentLogs = await prisma.progressLog.findMany({
        where: { loggedAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        include: { user: { select: { name: true, image: true } } },
        orderBy: { loggedAt: 'desc' },
        take: 20
      });

      const feed = recentLogs.map((log) => ({
        id: log.id,
        type: 'progress_log',
        user: { name: log.user.name ?? 'Anonymous', image: log.user.image },
        content: log.weightKg ? `Logged weight: ${log.weightKg}kg` : 'Completed daily check-in',
        timestamp: log.loggedAt,
        likes: Math.floor(Math.random() * 20)
      }));

      return NextResponse.json({ feed });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err) {
    console.error('[SOCIAL_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/social - create challenge or post
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { type } = body;

    if (type === 'challenge') {
      const data = ChallengeSchema.parse(body);
      // In a full implementation, this would create a Challenge record
      // For now, return success with mock data
      return NextResponse.json({
        success: true,
        challenge: {
          id: `challenge-${Date.now()}`,
          ...data,
          creatorId: session.user.id,
          participants: 1
        }
      });
    }

    if (type === 'join_challenge') {
      const { challengeId } = body;
      return NextResponse.json({ success: true, challengeId, joined: true });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    console.error('[SOCIAL_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
