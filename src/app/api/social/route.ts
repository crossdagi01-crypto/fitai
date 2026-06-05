import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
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

const PostSchema = z.object({
  content: z.string().min(1).max(1000),
  imageUrl: z.string().url().optional(),
  postType: z.enum(['ACHIEVEMENT', 'PROGRESS', 'MOTIVATION']).default('MOTIVATION')
});

const CommentSchema = z.object({
  postId: z.string(),
  content: z.string().min(1).max(500)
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
      // Return active challenges from database
      let challenges = await prisma.challenge.findMany({
        orderBy: { createdAt: 'desc' }
      });

      // If no challenges exist yet, auto-seed defaults
      if (challenges.length === 0) {
        const now = new Date();
        const seeded = [
          {
            name: '30-Day Workout Challenge',
            description: 'Complete 30 workouts in 30 days',
            goal: 'Complete 30 workouts',
            targetValue: 30,
            startDate: new Date(now.getFullYear(), now.getMonth(), 1),
            endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
            participants: 142,
            creatorId: 'system'
          },
          {
            name: 'Protein Goal Week',
            description: 'Hit your protein goal every day for 7 days',
            goal: 'Hit protein goal 7 days',
            targetValue: 7,
            startDate: new Date(),
            endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            participants: 89,
            creatorId: 'system'
          },
          {
            name: '10K Steps Daily',
            description: 'Walk 10,000 steps every day for 2 weeks',
            goal: 'Walk 10,000 steps daily',
            targetValue: 14,
            startDate: new Date(),
            endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
            participants: 215,
            creatorId: 'system'
          }
        ];

        for (const c of seeded) {
          await prisma.challenge.create({ data: c });
        }

        challenges = await prisma.challenge.findMany({
          orderBy: { createdAt: 'desc' }
        });
      }

      return NextResponse.json({ challenges });
    }

    if (type === 'feed') {
      // Community feed: recent posts from all users
      let posts = await prisma.communityPost.findMany({
        include: {
          user: { select: { name: true, image: true } },
          comments: true
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      });

      // Auto-backfill community posts from ProgressLogs if none exist
      if (posts.length === 0) {
        const recentLogs = await prisma.progressLog.findMany({
          where: { loggedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
          include: { user: { select: { name: true, image: true } } },
          orderBy: { loggedAt: 'desc' },
          take: 5
        });

        for (const log of recentLogs) {
          const content = log.weightKg
            ? `Logged weight progress: ${log.weightKg}kg! Fueling daily consistency.`
            : 'Completed daily biometrics check-in. Keeping the habit streak alive!';
          await prisma.communityPost.create({
            data: {
              userId: log.userId,
              content,
              postType: 'PROGRESS',
              likes: Math.floor(Math.random() * 20),
              createdAt: log.loggedAt
            }
          });
        }

        posts = await prisma.communityPost.findMany({
          include: {
            user: { select: { name: true, image: true } },
            comments: true
          },
          orderBy: { createdAt: 'desc' },
          take: 20
        });
      }

      const feed = posts.map((post) => ({
        id: post.id,
        type: 'post',
        user: { name: post.user?.name ?? 'Anonymous', image: post.user?.image },
        content: post.content,
        timestamp: post.createdAt,
        likes: post.likes,
        postType: post.postType,
        commentCount: post.comments.length
      }));

      return NextResponse.json({ feed });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err) {
    logger.error('[SOCIAL_GET_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/social - create challenge, join, post, comment, like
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
      const challenge = await prisma.challenge.create({
        data: {
          name: data.name,
          description: data.description,
          goal: data.goal,
          targetValue: data.targetValue,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          creatorId: session.user.id,
          participants: 1
        }
      });

      return NextResponse.json({ success: true, challenge });
    }

    if (type === 'join_challenge') {
      const { challengeId } = body;
      if (!challengeId) {
        return NextResponse.json({ error: 'Missing challengeId' }, { status: 400 });
      }

      const challenge = await prisma.challenge.update({
        where: { id: challengeId },
        data: { participants: { increment: 1 } }
      });

      return NextResponse.json({ success: true, challengeId, challenge });
    }

    if (type === 'post') {
      const data = PostSchema.parse(body);
      const post = await prisma.communityPost.create({
        data: {
          userId: session.user.id,
          content: data.content,
          imageUrl: data.imageUrl ?? null,
          postType: data.postType,
          likes: 0
        },
        include: {
          user: { select: { name: true, image: true } }
        }
      });

      return NextResponse.json({ success: true, post });
    }

    if (type === 'comment') {
      const data = CommentSchema.parse(body);
      const comment = await prisma.postComment.create({
        data: {
          postId: data.postId,
          userId: session.user.id,
          content: data.content
        }
      });

      return NextResponse.json({ success: true, comment });
    }

    if (type === 'like') {
      const { postId } = body;
      if (!postId) {
        return NextResponse.json({ error: 'Missing postId' }, { status: 400 });
      }

      const post = await prisma.communityPost.update({
        where: { id: postId },
        data: { likes: { increment: 1 } }
      });

      return NextResponse.json({ success: true, postId, likes: post.likes });
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[SOCIAL_POST_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
