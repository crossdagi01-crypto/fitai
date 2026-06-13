import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { receiverId, text } = await req.json();

    if (!receiverId || !text) {
      return NextResponse.json({ error: 'Missing receiverId or message text' }, { status: 400 });
    }

    const message = await prisma.coachMessage.create({
      data: {
        senderId: session.user.id,
        receiverId,
        text
      }
    });

    return NextResponse.json({ success: true, message });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
