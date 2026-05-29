import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const StatusSchema = z.object({
  status: z.enum(['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'FLAGGED', 'ARCHIVED'])
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ planId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { planId } = await params;
  const body = await req.json();

  const parsed = StatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const updated = await prisma.mealPlan.update({
    where: { id: planId },
    data: { status: parsed.data.status }
  });

  return NextResponse.json({ id: updated.id, status: updated.status });
}
