const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();
  const email = 'crossdagifx1@gmail.com';
  const plainPassword = 'Dagi1431';
  const hashedPassword = await bcrypt.hash(plainPassword, 12);

  try {
    console.log(`Locating user with email ${email}...`);
    let user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true }
    });

    if (!user) {
      console.log(`User ${email} does not exist. Creating new user...`);
      user = await prisma.user.create({
        data: {
          email,
          name: 'Dagmawi FX',
          role: 'ADMIN',
          password: hashedPassword
        },
        include: { profile: true }
      });
    } else {
      console.log(`User found. Upgrading role to ADMIN and setting password...`);
      user = await prisma.user.update({
        where: { email },
        data: {
          role: 'ADMIN',
          password: hashedPassword
        },
        include: { profile: true }
      });
    }

    const userId = user.id;
    console.log(`User configured. ID: ${userId}, Role: ${user.role}`);

    // Create profile if not exists
    if (!user.profile) {
      console.log('Creating User Profile...');
      await prisma.userProfile.create({
        data: {
          userId,
          onboardingComplete: true,
          gender: 'MALE',
          age: 26,
          weightKg: 78,
          heightCm: 180,
          activityLevel: 'ACTIVE',
          goal: 'MUSCLE_GAIN',
          fitnessLevel: 'INTERMEDIATE',
          currentStreak: 5,
          tdee: 2700
        }
      });
    } else {
      console.log('Upgrading User Profile onboarding status...');
      await prisma.userProfile.update({
        where: { userId },
        data: {
          onboardingComplete: true,
          currentStreak: 5,
          tdee: 2700
        }
      });
    }

    console.log('Seeding training program and completed session...');

    // 1. Create a training program if not exists
    let program = await prisma.trainingProgram.findFirst({
      where: { userId }
    });

    if (!program) {
      console.log('Creating new Training Program...');
      program = await prisma.trainingProgram.create({
        data: {
          userId,
          name: 'Hypertrophy Biometrics Demo',
          goal: 'MUSCLE_GAIN',
          totalWeeks: 8,
          daysPerWeek: 3,
          startDate: new Date(),
          status: 'active',
          generalNotes: 'Seeded for biometrics and muscle highlighter visualization verification.'
        }
      });
    }

    // 2. Create a completed training session for today
    const today = new Date();
    console.log('Creating completed Training Session for today:', today.toISOString());

    const session = await prisma.trainingSession.create({
      data: {
        userId,
        programId: program.id,
        weekNumber: 1,
        dayOfWeek: today.getDay() === 0 ? 7 : today.getDay(),
        scheduledDate: today,
        sessionType: 'Full Body A',
        durationMin: 60,
        durationMinActual: 65,
        status: 'COMPLETED',
        completedAt: today,
        notes: 'Great session! High energy levels.',
        exercises: {
          create: [
            {
              exerciseName: 'bench press',
              primaryMuscles: ['chest', 'triceps'],
              secondaryMuscles: ['front_deltoid'],
              sets: 8,
              repsTarget: '8-12',
              restSeconds: 90,
              orderIndex: 0
            },
            {
              exerciseName: 'squat',
              primaryMuscles: ['quad', 'glutes'],
              secondaryMuscles: ['hamstring', 'lower_back', 'calves'],
              sets: 6,
              repsTarget: '6-8',
              restSeconds: 120,
              orderIndex: 1
            },
            {
              exerciseName: 'pull-up',
              primaryMuscles: ['latissimus_dorsi', 'biceps'],
              secondaryMuscles: ['upper_back', 'rear_deltoid'],
              sets: 5,
              repsTarget: '8-10',
              restSeconds: 90,
              orderIndex: 2
            }
          ]
        }
      }
    });

    // 3. Create exercise logs
    console.log('Creating Exercise Logs for the session...');
    
    // Bench press logs: 8 sets
    for (let set = 1; set <= 8; set++) {
      await prisma.exerciseLog.create({
        data: {
          userId,
          sessionId: session.id,
          exerciseName: 'bench press',
          setNumber: set,
          repsCompleted: 10,
          weightKg: 80,
          rpe: 8,
          loggedAt: today
        }
      });
    }

    // Squat logs: 6 sets
    for (let set = 1; set <= 6; set++) {
      await prisma.exerciseLog.create({
        data: {
          userId,
          sessionId: session.id,
          exerciseName: 'squat',
          setNumber: set,
          repsCompleted: 8,
          weightKg: 100,
          rpe: 9,
          loggedAt: today
        }
      });
    }

    // Pull-up logs: 5 sets
    for (let set = 1; set <= 5; set++) {
      await prisma.exerciseLog.create({
        data: {
          userId,
          sessionId: session.id,
          exerciseName: 'pull-up',
          setNumber: set,
          repsCompleted: 8,
          weightKg: 0,
          rpe: 8,
          loggedAt: today
        }
      });
    }

    console.log(`Successfully seeded database for user ${email}!`);

  } catch (err) {
    console.error('Error seeding user data:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
