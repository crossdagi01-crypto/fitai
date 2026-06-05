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

  const targetStatus = parsed.data.status;

  try {
    const mealPlan = await prisma.mealPlan.findUnique({
      where: { id: planId }
    });

    if (mealPlan) {
      const updated = await prisma.mealPlan.update({
        where: { id: planId },
        data: { status: targetStatus }
      });
      return NextResponse.json({ id: updated.id, status: updated.status });
    }

    const trainingProgram = await prisma.trainingProgram.findUnique({
      where: { id: planId }
    });

    if (trainingProgram) {
      let statusString = 'pending_review';
      if (targetStatus === 'APPROVED') statusString = 'active';
      if (targetStatus === 'FLAGGED') statusString = 'flagged';
      if (targetStatus === 'ARCHIVED') statusString = 'archived';
      if (targetStatus === 'PENDING_REVIEW') statusString = 'pending_review';
      if (targetStatus === 'UNDER_REVIEW') statusString = 'under_review';

      const result = await prisma.$transaction(async (tx) => {
        if (statusString === 'active') {
          await tx.trainingProgram.updateMany({
            where: { userId: trainingProgram.userId, status: 'active', id: { not: planId } },
            data: { status: 'archived' }
          });
        }

        const updated = await tx.trainingProgram.update({
          where: { id: planId },
          data: { status: statusString }
        });

        return updated;
      });

      return NextResponse.json({ id: result.id, status: targetStatus });
    }

    return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
