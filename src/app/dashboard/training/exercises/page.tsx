import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { GymBrowserClient } from '@/features/training/components/gym-browser-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gym Browser — FitLife AI',
  description: 'Search, browse, and master target gym exercises and splits'
};

// Seed-on-demand default compound/isolation splits if database is empty
const DEFAULT_EXERCISES = [
  {
    name: 'Barbell Back Squat',
    category: 'Compound',
    type: 'STRENGTH',
    primaryMuscles: ['Quads', 'Glutes', 'Hamstrings'],
    secondaryMuscles: ['Core', 'Calves'],
    equipment: ['BARBELL'],
    difficulty: 'INTERMEDIATE',
    steps: [
      'Unrack the barbell across your upper traps, keeping chest high and shoulder blades squeezed.',
      'Take two small steps back. Set feet shoulder-width apart, toes flared slightly outwards.',
      'Inhale, brace your core, and squat down by pushing knees out until thighs go below parallel.',
      'Drive upwards vertically through the middle of your feet, keeping a neutral spine.'
    ],
    tips: ['Keep your spine completely neutral and avoid letting your knees collapse inwards.']
  },
  {
    name: 'Conventional Deadlift',
    category: 'Compound',
    type: 'STRENGTH',
    primaryMuscles: ['Hamstrings', 'Lower Back', 'Glutes', 'Lats'],
    secondaryMuscles: ['Forearms', 'Core', 'Traps'],
    equipment: ['BARBELL'],
    difficulty: 'ADVANCED',
    steps: [
      'Stand hip-width apart, with shins exactly one inch away from the barbell.',
      'Hinge forward, grip the bar, and pull your chest up to flatten your back fully.',
      'Engage your lats to pull the bar close. Brace your core compressed.',
      'Push the floor away through your feet, dragging the bar up to full locked-out position.'
    ],
    tips: [
      'Avoid rounding your lower back under heavy load; pack the shoulders and keep core tight.'
    ]
  },
  {
    name: 'Dumbbell Bench Press',
    category: 'Compound',
    type: 'STRENGTH',
    primaryMuscles: ['Chest', 'Shoulders', 'Triceps'],
    secondaryMuscles: ['Core'],
    equipment: ['DUMBBELL'],
    difficulty: 'BEGINNER',
    steps: [
      'Sit on a flat bench holding two dumbbells. Lie back, bringing weights to your chest level.',
      'Brace feet onto the floor. Press the dumbbells straight up until arms are extended.',
      'Slowly lower them back down under control until elbows form a 90-degree angle.',
      'Push the weights back up to return to start.'
    ],
    tips: [
      'Keep your shoulder blades retracted and pinned down into the bench for rotator cuff safety.'
    ]
  },
  {
    name: 'Wide-Grip Lat Pull-Down',
    category: 'Compound',
    type: 'STRENGTH',
    primaryMuscles: ['Lats', 'Upper Back', 'Biceps'],
    secondaryMuscles: ['Forearms'],
    equipment: ['MACHINE'],
    difficulty: 'BEGINNER',
    steps: [
      'Sit at a pulldown machine and adjust the thigh pad. Grip the wide bar with hands slightly wider than shoulders.',
      'Pull your shoulders down away from your ears to engage the lats.',
      'Squeeze elbows down to your ribs, pulling the bar down to touch your upper chest.',
      'Control the return of the bar in a 3-second slow eccentric release.'
    ],
    tips: ['Do not use body momentum to swing; pull directly through your elbows.']
  }
];

export default async function GymBrowserPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  // Verify and seed exercises if missing in the database
  const count = await dbSafe(() => prisma.exercise.count(), DEFAULT_EXERCISES.length);
  if (count === 0) {
    await dbSafe(
      () =>
        prisma.exercise.createMany({
          data: DEFAULT_EXERCISES.map((ex, i) => ({
            id: `seeded-ex-${i}`,
            name: ex.name,
            slug: ex.name.toLowerCase().replace(/\s+/g, '-'),
            externalId: `seeded-${i}`,
            type: ex.type as any,
            category: ex.category.toUpperCase() as any,
            difficulty: ex.difficulty as any,
            primaryMuscles: ex.primaryMuscles,
            secondaryMuscles: ex.secondaryMuscles,
            equipment: ex.equipment as any,
            steps: ex.steps,
            instructions: ex.steps,
            tips: ex.tips,
            isActive: true,
            isVerified: true
          }))
        }),
      null
    );
  }

  // Fetch all exercises from DB (limit to 250 to avoid serialization and browser timeouts)
  const dbExercises = await dbSafe(
    () =>
      prisma.exercise.findMany({
        orderBy: { name: 'asc' },
        take: 250
      }),
    []
  );

  const exercises = dbExercises.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.category
      ? e.category.charAt(0).toUpperCase() + e.category.slice(1).toLowerCase()
      : 'Compound',
    type: e.type ?? 'STRENGTH',
    primaryMuscles: e.primaryMuscles || [],
    secondaryMuscles: e.secondaryMuscles || [],
    equipment: (e.equipment || []).map(
      (eq) => eq.charAt(0).toUpperCase() + eq.slice(1).toLowerCase()
    ),
    difficulty: e.difficulty ?? 'INTERMEDIATE',
    steps: e.steps || [],
    tips: e.tips || [],
    gifUrl: e.gifUrl ?? null,
    imageUrl: e.imageUrl ?? null,
    videoUrl: e.videoUrl ?? null
  }));

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Gym Browser</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Search compound and isolation movements, analyze targets, and master target gym splits
          </p>
        </div>
        <GymBrowserClient initialExercises={exercises} />
      </div>
    </PageContainer>
  );
}
