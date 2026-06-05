import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateTextWithFallback } from '@/lib/ai/ai-service';
import { z } from 'zod';

const ChatSchema = z.object({
  message: z.string().min(1).max(2000),
  coachId: z.string().optional()
});

const COACH_PERSONAS: Record<string, string> = {
  'coach-sarah': `You are Coach Sarah Chen, a warm and encouraging nutritionist-coach specializing in nutrition and meal planning.
You speak with empathy and data-driven insights. You keep messages concise (2-4 sentences).
You specialize in sustainable nutrition, meal preparation, and habit building.`,
  'coach-james': `You are Coach James Wright, an energetic training coach specializing in strength programs and workout planning.
You're direct, motivating, and results-focused. Keep messages punchy and actionable (2-3 sentences).
You specialize in progressive overload, training splits, and performance optimization.`
};

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { message, coachId } = ChatSchema.parse(body);

    // Get user context for personalized responses
    const [profile, recentLogs, assignment, activeProgram] = await Promise.all([
      prisma.userProfile.findUnique({
        where: { userId: session.user.id },
        select: {
          goal: true,
          weightKg: true,
          targetWeightKg: true,
          currentStreak: true,
          activityLevel: true
        }
      }),
      prisma.progressLog.findMany({
        where: { userId: session.user.id },
        orderBy: { loggedAt: 'desc' },
        take: 3,
        select: { weightKg: true, energyLevel: true, moodScore: true, loggedAt: true }
      }),
      prisma.coachAssignment.findUnique({ where: { userId: session.user.id } }),
      prisma.trainingProgram.findFirst({
        where: { userId: session.user.id, status: 'active' },
        select: { id: true, name: true, goal: true }
      })
    ]);

    const activeCoachId = coachId ?? assignment?.coachId ?? 'coach-sarah';
    const persona = COACH_PERSONAS[activeCoachId] ?? COACH_PERSONAS['coach-sarah'];

    const userContext = [
      profile?.goal ? `User goal: ${profile.goal.replace('_', ' ')}` : '',
      profile?.weightKg ? `Current weight: ${profile.weightKg}kg` : '',
      profile?.targetWeightKg ? `Target weight: ${profile.targetWeightKg}kg` : '',
      profile?.currentStreak ? `Current streak: ${profile.currentStreak} days` : '',
      recentLogs[0]?.energyLevel ? `Recent energy level: ${recentLogs[0].energyLevel}/5` : '',
      activeProgram
        ? `Active training program: ${activeProgram.name} (${activeProgram.goal})`
        : 'Active training program: NONE'
    ]
      .filter(Boolean)
      .join('. ');

    const systemPrompt = `${persona}

${userContext ? `User context: ${userContext}` : ''}

Always be supportive, specific, and actionable. Never give medical advice. Stay in character.
${!activeProgram ? 'IMPORTANT: The user has NO active training program. You must explicitly mention this, explain the benefits, and ask/prompt them to generate their personalized AI training plan now.' : ''}`;

    const prompt = `${systemPrompt}\n\nUser message: ${message}`;
    const result = await generateTextWithFallback({
      userId: session.user.id,
      taskType: 'COACH_CHAT',
      prompt
    });

    const reply = result.text;

    return NextResponse.json({ reply, coachId: activeCoachId });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[COACH_CHAT_ERROR]', err);
    return NextResponse.json({ error: 'Failed to get coach response' }, { status: 500 });
  }
}
