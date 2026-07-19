const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- Seeding Social Challenges and Community Feed ---');

// 1. Get or create Dagmawi user ID
let user = await prisma.user.findFirst({
  where: { email: 'crossdagi@gmail.com' }
});

if (!user) {
  console.log('User not found, creating crossdagi@gmail.com demo user...');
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

  // 2. Seed Challenges if none exist
  const existingChallenges = await prisma.challenge.count();
  if (existingChallenges === 0) {
    console.log('No challenges found. Seeding default active challenges...');
    const now = new Date();
    const seeded = [
      {
        name: '30-Day Workout Challenge',
        description: 'Complete 30 workouts in 30 days to build raw consistency.',
        goal: 'Complete 30 workouts',
        targetValue: 30,
        startDate: new Date(now.getFullYear(), now.getMonth(), 1),
        endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
        participants: 142,
        creatorId: 'system'
      },
      {
        name: 'Protein Goal Week',
        description: 'Hit your customized daily protein target every day for 7 days.',
        goal: 'Hit protein goal 7 days',
        targetValue: 7,
        startDate: new Date(),
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        participants: 89,
        creatorId: 'system'
      },
      {
        name: '10K Steps Daily',
        description: 'Walk 10,000 steps every day for 2 weeks to maximize calorie burn.',
        goal: 'Walk 10,000 steps daily',
        targetValue: 14,
        startDate: new Date(),
        endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        participants: 215,
        creatorId: 'system'
      }
    ];

    for (const c of seeded) {
      await prisma.challenge.create({ data: c });
    }
    console.log('Seeded default challenges successfully!');
  } else {
    console.log(`Challenges already exist: count = ${existingChallenges}`);
  }

  // 3. Seed Community Posts if none exist
  const existingPosts = await prisma.communityPost.count();
  if (existingPosts === 0) {
    console.log('No community posts found. Seeding progress community feed...');
    
    // Check for recent progress logs to translate into posts
    const recentLogs = await prisma.progressLog.findMany({
      where: { userId: user.id },
      orderBy: { loggedAt: 'desc' },
      take: 5
    });

    if (recentLogs.length > 0) {
      for (const log of recentLogs) {
        const content = log.weightKg 
          ? `Logged weight progress: ${log.weightKg}kg! Fueling daily consistency.` 
          : 'Completed daily biometrics check-in. Keeping the habit streak alive!';
        await prisma.communityPost.create({
          data: {
            userId: user.id,
            content,
            postType: 'PROGRESS',
            likes: Math.floor(Math.random() * 20),
            createdAt: log.loggedAt
          }
        });
      }
      console.log(`Seeded ${recentLogs.length} posts from progress logs!`);
    } else {
      // Direct mock posts if user has no logs
      const mocks = [
        {
          userId: user.id,
          content: 'Crushed my morning upper-body workout session! Feeling optimized and energized.',
          postType: 'MOTIVATION',
          likes: 12
        },
        {
          userId: user.id,
          content: 'Unlocked a new level achievement today! Level 5 reached! 🔥',
          postType: 'ACHIEVEMENT',
          likes: 24
        }
      ];
      for (const m of mocks) {
        await prisma.communityPost.create({ data: m });
      }
      console.log('Seeded manual fallback motivation posts successfully!');
    }
  } else {
    console.log(`Community posts already exist: count = ${existingPosts}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
