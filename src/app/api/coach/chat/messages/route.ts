import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const targetId = searchParams.get('clientId') || '';

    if (!targetId) {
      return NextResponse.json({ error: 'Missing target client/coach ID' }, { status: 400 });
    }

    const messages = await prisma.coachMessage.findMany({
      where: {
        OR: [
          { senderId: session.user.id, receiverId: targetId },
          { senderId: targetId, receiverId: session.user.id }
        ]
      },
      orderBy: { createdAt: 'asc' }
    });

    return NextResponse.json({ messages });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
