const { PrismaClient } = require('@prisma/client');

async function main() {
  const prisma = new PrismaClient();
  try {
    console.log('Connecting to database...');
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        name: true
      }
    });
    console.log('--- Users in database ---');
    console.log(JSON.stringify(users, null, 2));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(today);
    weekStart.setDate(diff);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    weekEnd.setHours(0, 0, 0, 0);

    console.log(`\nWeekly date range: ${weekStart.toISOString()} to ${weekEnd.toISOString()}`);

    const sessions = await prisma.trainingSession.findMany({
      include: {
        user: {
          select: {
            email: true,
            role: true
          }
        },
        logs: true
      }
    });

    console.log('\n--- Training Sessions this week ---');
    console.log(JSON.stringify(sessions.map(s => ({
      id: s.id,
      user: s.user.email,
      role: s.user.role,
      status: s.status,
      scheduledDate: s.scheduledDate,
      logsCount: s.logs.length
    })), null, 2));

  } catch (err) {
    console.error('Error during DB diagnostics:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
