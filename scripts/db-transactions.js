const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const events = await prisma.subscriptionEvent.findMany({
    where: { userId: 'cmpglqx4y0000gdlo5zuk75rd' },
    orderBy: { createdAt: 'asc' }
  });
  console.log("SUBSCRIPTION EVENTS:", events);
  await prisma.$disconnect();
}
run();
