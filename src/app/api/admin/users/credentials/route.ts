import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { targetUserId, email, password } = await req.json();

    if (!targetUserId) {
      return NextResponse.json({ error: 'Missing targetUserId' }, { status: 400 });
    }

    const updateData: any = {};
    if (email) {
      updateData.email = email.toLowerCase().trim();
    }
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    // Update the user
    const user = await prisma.user.update({
      where: { id: targetUserId },
      data: updateData,
      select: { id: true, email: true, role: true }
    });

    return NextResponse.json({ success: true, user });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
