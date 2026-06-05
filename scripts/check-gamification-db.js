const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- Direct Database Verification of Gamification & Social Systems ---');
  
  // 1. Find User
  const user = await prisma.user.findFirst({
    where: { email: 'crossdagi@gmail.com' }
  });
  
  if (!user) {
    console.error('ERROR: crossdagi@gmail.com user not found in database!');
    return;
  }
  
  console.log(`\nFound User: ${user.name} (${user.email}) [ID: ${user.id}]`);
  
  // 2. Query UserXp
  const userXp = await prisma.userXp.findUnique({
    where: { userId: user.id }
  });
  
  console.log('\n--- USER XP & LEVEL STATUS ---');
  if (userXp) {
    console.log(`Total XP: ${userXp.xpTotal}`);
    console.log(`Level: ${userXp.level}`);
    console.log(`Current Level XP: ${userXp.xpCurrent}`);
    console.log(`Created At: ${userXp.createdAt}`);
  } else {
    console.log('No UserXp record found yet (needs first load/trigger to backfill)');
  }
  
  // 3. Query Achievements
  const achievements = await prisma.userAchievement.findMany({
    where: { userId: user.id }
  });
  
  console.log(`\n--- UNLOCKED BADGES/ACHIEVEMENTS (${achievements.length}) ---`);
  achievements.forEach((ach) => {
    console.log(`- [${ach.achievementId}] ${ach.name}: "${ach.description}" (Icon: ${ach.iconUrl || '🏅'}) - Unlocked: ${ach.unlockedAt}`);
  });
  
  // 4. Query XP Transactions
  const txs = await prisma.xpTransaction.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 5
  });
  
  console.log('\n--- RECENT XP TRANSACTIONS (Max 5) ---');
  txs.forEach((tx) => {
    console.log(`- +${tx.xpAmount} XP for action "${tx.actionType}" on ${tx.createdAt}`);
  });
  
  // 5. Query Challenges
  const challenges = await prisma.challenge.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5
  });
  
  console.log(`\n--- ACTIVE CHALLENGES (${challenges.length}) ---`);
  challenges.forEach((c) => {
    console.log(`- "${c.name}" - Goal: ${c.goal} (${c.participants} participants)`);
  });
  
  // 6. Query Community Feed
  const posts = await prisma.communityPost.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: {
      user: { select: { name: true } },
      comments: true
    }
  });
  
  console.log(`\n--- RECENT COMMUNITY FEED POSTS (${posts.length}) ---`);
  posts.forEach((p) => {
    console.log(`- [${p.postType}] By ${p.user?.name || 'Anonymous'}: "${p.content}" (${p.likes} likes, ${p.comments.length} comments)`);
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
