import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { prisma } from '@/lib/prisma';
import { assignCoach, COACHES } from '@/lib/ai/persona-engine';
import { calculateTDEE, calculateMacros } from '@/lib/utils/tdee';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const OnboardingSchema = z.object({
  name: z.string().min(1),
  age: z.number().min(16).max(80),
  sex: z.enum(['MALE', 'FEMALE']),
  heightCm: z.number().min(140).max(220),
  weightKg: z.number().min(30).max(300),
  bodyFatPct: z.number().nullable(),
  goal: z.enum(['HEALTHY', 'MUSCLE_GAIN', 'WEIGHT_LOSS', 'WEIGHT_GAIN']),
  targetWeightKg: z.number().nullable(),
  targetMuscles: z.array(z.string()),
  activityLevel: z.enum([
    'SEDENTARY',
    'LIGHTLY_ACTIVE',
    'MODERATELY_ACTIVE',
    'VERY_ACTIVE',
    'ATHLETE'
  ]),
  experience: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  injuries: z.string().optional(),
  restrictions: z.array(z.string()),
  allergies: z.array(z.string()),
  cuisines: z.array(z.string()),
  mealCount: z.number().min(2).max(6),
  cookTime: z.string(),
  trainingDaysPerWeek: z.number().min(1).max(7),
  preferredWorkoutTime: z.string(),
  workoutLocation: z.enum(['GYM', 'HOME', 'OUTDOOR', 'MIXED']),
  equipment: z.array(z.string())
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const data = OnboardingSchema.parse(body);

    const tdee = calculateTDEE(
      data.weightKg,
      data.heightCm,
      data.age,
      data.sex,
      data.activityLevel
    );
    const macros = calculateMacros(data.weightKg, data.bodyFatPct, data.goal, tdee);
    const coachId = assignCoach(data.goal);
    const coachProfile = COACHES[coachId];

    // Run all DB writes in a transaction
    await prisma.$transaction([
      // Ensure the coach User exists to satisfy foreign key constraints
      prisma.user.upsert({
        where: { id: coachId },
        create: {
          id: coachId,
          name: coachProfile.name,
          email: `${coachId}@fitlife.ai`,
          role: 'COACH',
          image: coachProfile.avatar
        },
        update: {
          name: coachProfile.name,
          role: 'COACH',
          image: coachProfile.avatar
        }
      }),
      // Ensure the CoachProfile exists
      prisma.coachProfile.upsert({
        where: { userId: coachId },
        create: {
          userId: coachId,
          fullName: coachProfile.name,
          email: `${coachId}@fitlife.ai`,
          bio: coachProfile.personality,
          specialties: coachProfile.specialty.split(',').map((s) => s.trim()),
          status: 'APPROVED'
        },
        update: {
          fullName: coachProfile.name,
          bio: coachProfile.personality,
          specialties: coachProfile.specialty.split(',').map((s) => s.trim())
        }
      }),
      // Update user name
      prisma.user.update({
        where: { id: session.user.id },
        data: { name: data.name }
      }),
      // Upsert profile
      prisma.userProfile.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          age: data.age,
          sex: data.sex,
          heightCm: data.heightCm,
          weightKg: data.weightKg,
          bodyFatPct: data.bodyFatPct,
          goal: data.goal,
          targetWeightKg: data.targetWeightKg,
          activityLevel: data.activityLevel,
          experience: data.experience,
          injuries: data.injuries,
          tdee,
          trainingDaysPerWeek: data.trainingDaysPerWeek,
          preferredWorkoutTime: data.preferredWorkoutTime,
          workoutLocation: data.workoutLocation,
          equipment: data.equipment,
          targetMuscles: data.targetMuscles,
          onboardingComplete: true
        },
        update: {
          age: data.age,
          sex: data.sex,
          heightCm: data.heightCm,
          weightKg: data.weightKg,
          bodyFatPct: data.bodyFatPct,
          goal: data.goal,
          targetWeightKg: data.targetWeightKg,
          activityLevel: data.activityLevel,
          experience: data.experience,
          injuries: data.injuries,
          tdee,
          trainingDaysPerWeek: data.trainingDaysPerWeek,
          preferredWorkoutTime: data.preferredWorkoutTime,
          workoutLocation: data.workoutLocation,
          equipment: data.equipment,
          targetMuscles: data.targetMuscles,
          onboardingComplete: true
        }
      }),
      // Upsert dietary preferences
      prisma.dietaryPreference.upsert({
        where: { userId: session.user.id },
        create: {
          userId: session.user.id,
          restrictions: data.restrictions,
          allergies: data.allergies,
          cuisines: data.cuisines,
          mealCount: data.mealCount,
          cookTime: data.cookTime
        },
        update: {
          restrictions: data.restrictions,
          allergies: data.allergies,
          cuisines: data.cuisines,
          mealCount: data.mealCount,
          cookTime: data.cookTime
        }
      }),
      // Upsert coach assignment
      prisma.coachAssignment.upsert({
        where: { userId: session.user.id },
        create: { userId: session.user.id, coachId },
        update: { coachId }
      })
    ]);

    return NextResponse.json({
      success: true,
      tdee,
      macros,
      coachId
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[ONBOARDING_COMPLETE_ERROR]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
