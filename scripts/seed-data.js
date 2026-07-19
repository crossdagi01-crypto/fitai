const { PrismaClient } = require('@prisma/client');

async function main() {
const prisma = new PrismaClient();

// Find or create the demo user
let user = await prisma.user.findFirst({
  where: { email: 'crossdagi@gmail.com' }
});

if (!user) {
  console.log('Creating demo user: crossdagi@gmail.com...');
  user = await prisma.user.create({
    data: {
      email: 'crossdagi@gmail.com',
      name: 'Dagmawi Demo',
      role: 'CLIENT',
    }
  });
  console.log('Created user:', user.id);
} else {
  console.log('Found existing user:', user.id);
}

const userId = user.id;
  
  try {
    console.log('Seeding demo training program and session...');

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

    console.log('Successfully seeded database for client biometrics visualization!');

  } catch (err) {
    console.error('Error seeding data:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
