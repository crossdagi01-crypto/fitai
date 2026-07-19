import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import { CoachChatClient } from '@/features/coach/components/coach-chat-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Coach Chat — FitLife AI',
  description: 'Chat with your personal AI fitness coach'
};

export default async function CoachChatPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const assignment = await dbSafe(
    () => prisma.coachAssignment.findUnique({ where: { userId: session.user.id } }),
    null
  );

  return <CoachChatClient assignedCoachId={assignment?.coachId ?? 'coach-sarah'} />;
}
