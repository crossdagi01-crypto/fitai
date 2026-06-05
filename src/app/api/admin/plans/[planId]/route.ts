import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const EditMealPlanSchema = z.object({
  totalKcal: z.number().optional(),
  proteinG: z.number().optional(),
  carbsG: z.number().optional(),
  fatG: z.number().optional(),
  notes: z.string().optional(),
  shoppingList: z.array(z.string()).optional(),
  coachMessage: z.string().optional(),
  status: z.enum(['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'FLAGGED', 'ARCHIVED']).optional(),
  meals: z.array(
    z.object({
      id: z.string(),
      mealName: z.string(),
      scheduledAt: z.string().nullable(),
      totalKcal: z.number().nullable(),
      proteinG: z.number().nullable(),
      carbsG: z.number().nullable(),
      fatG: z.number().nullable(),
      foods: z.array(
        z.object({
          id: z.string().optional(),
          foodId: z.string(),
          foodName: z.string(),
          amountG: z.number().nullable(),
          calories: z.number().nullable(),
          proteinG: z.number().nullable(),
          carbsG: z.number().nullable(),
          fatG: z.number().nullable()
        })
      )
    })
  )
});

const EditTrainingProgramSchema = z.object({
  name: z.string().optional(),
  generalNotes: z.string().optional(),
  status: z.enum(['PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'FLAGGED', 'ARCHIVED']).optional(),
  sessions: z.array(
    z.object({
      id: z.string(),
      sessionType: z.string(),
      durationMin: z.number().nullable(),
      intensityLevel: z.string().nullable(),
      estimatedKcalBurn: z.number().nullable(),
      warmupNotes: z.string().nullable(),
      cooldownNotes: z.string().nullable(),
      exercises: z.array(
        z.object({
          id: z.string().optional(),
          exerciseName: z.string(),
          sets: z.number(),
          repsTarget: z.string(),
          restSeconds: z.number(),
          tempo: z.string().nullable(),
          notes: z.string().nullable()
        })
      )
    })
  )
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ planId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { planId } = await params;

  try {
    const mealPlan = await prisma.mealPlan.findUnique({
      where: { id: planId },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            profile: {
              select: {
                goal: true,
                age: true,
                sex: true,
                weightKg: true,
                heightCm: true,
                tdee: true
              }
            },
            dietary: {
              select: {
                restrictions: true,
                allergies: true,
                cuisines: true,
                mealCount: true
              }
            }
          }
        },
        meals: {
          orderBy: [{ dayNumber: 'asc' }, { mealNumber: 'asc' }],
          include: {
            foods: true
          }
        },
        review: true
      }
    });

    if (mealPlan) {
      return NextResponse.json({ type: 'meal', ...mealPlan });
    }

    const trainingProgram = await prisma.trainingProgram.findUnique({
      where: { id: planId },
      include: {
        user: {
          select: {
            name: true,
            email: true,
            profile: {
              select: {
                goal: true,
                age: true,
                sex: true,
                weightKg: true,
                heightCm: true
              }
            }
          }
        },
        sessions: {
          orderBy: [{ weekNumber: 'asc' }, { dayOfWeek: 'asc' }],
          include: {
            exercises: { orderBy: { orderIndex: 'asc' } }
          }
        }
      }
    });

    if (trainingProgram) {
      return NextResponse.json({ type: 'training', ...trainingProgram });
    }

    return NextResponse.json({ error: 'Plan not found' }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ planId: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { planId } = await params;
  const jsonBody = await req.json();

  try {
    const isTraining = await prisma.trainingProgram.findUnique({
      where: { id: planId }
    });

    if (isTraining) {
      const parsed = EditTrainingProgramSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
      }
      const data = parsed.data;

      const result = await prisma.$transaction(async (tx) => {
        let statusString = 'pending_review';
        if (data.status === 'APPROVED') statusString = 'active';
        if (data.status === 'FLAGGED') statusString = 'flagged';
        if (data.status === 'ARCHIVED') statusString = 'archived';
        if (data.status === 'PENDING_REVIEW') statusString = 'pending_review';
        if (data.status === 'UNDER_REVIEW') statusString = 'under_review';

        if (statusString === 'active') {
          await tx.trainingProgram.updateMany({
            where: { userId: isTraining.userId, status: 'active', id: { not: planId } },
            data: { status: 'archived' }
          });
        }

        const updatedProgram = await tx.trainingProgram.update({
          where: { id: planId },
          data: {
            name: data.name,
            generalNotes: data.generalNotes,
            status: statusString
          }
        });

        for (const s of data.sessions) {
          await tx.trainingSession.update({
            where: { id: s.id },
            data: {
              sessionType: s.sessionType,
              durationMin: s.durationMin ?? 60,
              intensityLevel: s.intensityLevel ?? 'MODERATE',
              estimatedKcalBurn: s.estimatedKcalBurn ?? 350,
              warmupNotes: s.warmupNotes,
              cooldownNotes: s.cooldownNotes
            }
          });

          const activeExerciseIds: string[] = [];

          for (const ex of s.exercises) {
            if (ex.id) {
              const updatedEx = await tx.sessionExercise.update({
                where: { id: ex.id },
                data: {
                  exerciseName: ex.exerciseName,
                  sets: ex.sets,
                  repsTarget: ex.repsTarget,
                  restSeconds: ex.restSeconds,
                  tempo: ex.tempo,
                  notes: ex.notes
                }
              });
              activeExerciseIds.push(updatedEx.id);
            } else {
              const newEx = await tx.sessionExercise.create({
                data: {
                  sessionId: s.id,
                  exerciseName: ex.exerciseName,
                  sets: ex.sets,
                  repsTarget: ex.repsTarget,
                  restSeconds: ex.restSeconds,
                  tempo: ex.tempo ?? '2-0-2-0',
                  notes: ex.notes ?? ''
                }
              });
              activeExerciseIds.push(newEx.id);
            }
          }

          await tx.sessionExercise.deleteMany({
            where: {
              sessionId: s.id,
              id: { notIn: activeExerciseIds }
            }
          });
        }

        return updatedProgram;
      });

      return NextResponse.json({ success: true, plan: result });
    }

    // Default to Meal Plan update
    const parsed = EditMealPlanSchema.safeParse(jsonBody);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
    }
    const data = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const updatedPlan = await tx.mealPlan.update({
        where: { id: planId },
        data: {
          totalKcal: data.totalKcal,
          proteinG: data.proteinG,
          carbsG: data.carbsG,
          fatG: data.fatG,
          notes: data.notes,
          shoppingList: data.shoppingList,
          status: data.status
        }
      });

      if (data.coachMessage !== undefined) {
        await tx.planReview.upsert({
          where: { mealPlanId: planId },
          create: {
            mealPlanId: planId,
            coachId: session.user.id,
            coachMessage: data.coachMessage,
            status: 'DELIVERED',
            deliveredAt: new Date()
          },
          update: {
            coachMessage: data.coachMessage,
            status: 'DELIVERED',
            deliveredAt: new Date()
          }
        });
      }

      for (const m of data.meals) {
        await tx.meal.update({
          where: { id: m.id },
          data: {
            mealName: m.mealName,
            scheduledAt: m.scheduledAt,
            totalKcal: m.totalKcal,
            proteinG: m.proteinG,
            carbsG: m.carbsG,
            fatG: m.fatG
          }
        });

        const activeFoodIds: string[] = [];

        for (const f of m.foods) {
          if (f.id) {
            const updatedFood = await tx.mealFood.update({
              where: { id: f.id },
              data: {
                foodId: f.foodId,
                foodName: f.foodName,
                amountG: f.amountG,
                calories: f.calories,
                proteinG: f.proteinG,
                carbsG: f.carbsG,
                fatG: f.fatG
              }
            });
            activeFoodIds.push(updatedFood.id);
          } else {
            const newFood = await tx.mealFood.create({
              data: {
                mealId: m.id,
                foodId: f.foodId,
                foodName: f.foodName,
                amountG: f.amountG,
                calories: f.calories,
                proteinG: f.proteinG,
                carbsG: f.carbsG,
                fatG: f.fatG
              }
            });
            activeFoodIds.push(newFood.id);
          }
        }

        await tx.mealFood.deleteMany({
          where: {
            mealId: m.id,
            id: { notIn: activeFoodIds }
          }
        });
      }

      return updatedPlan;
    });

    return NextResponse.json({ success: true, plan: result });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
