import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PUT(req: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'COACH' && session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { clientId, systemPromptOverride, mealPlanNotes, trainingNotes } = await req.json();

    if (!clientId) {
      return NextResponse.json({ error: 'Missing clientId' }, { status: 400 });
    }

    // 1. Update AI System Prompt Override (so AI follows coach guidelines)
    await prisma.userAiPreference.upsert({
      where: { userId: clientId },
      create: {
        userId: clientId,
        systemPromptOverride,
        updatedByAdminId: session.user.id
      },
      update: {
        systemPromptOverride,
        updatedByAdminId: session.user.id
      }
    });

    // 2. Update active MealPlan notes if any
    const activeMealPlan = await prisma.mealPlan.findFirst({
      where: { userId: clientId, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' }
    });
    if (activeMealPlan && mealPlanNotes) {
      await prisma.mealPlan.update({
        where: { id: activeMealPlan.id },
        data: { notes: mealPlanNotes }
      });
    }

    // 3. Update active TrainingProgram notes if any
    const activeProgram = await prisma.trainingProgram.findFirst({
      where: { userId: clientId, status: 'active' },
      orderBy: { createdAt: 'desc' }
    });
    if (activeProgram && trainingNotes) {
      await prisma.trainingProgram.update({
        where: { id: activeProgram.id },
        data: { generalNotes: trainingNotes }
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
