const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  for (let i = 1; i <= 15; i++) {
    console.log(`Connection attempt ${i}/15...`);
    try {
      const result = await prisma.$queryRaw`SELECT 1`;
      console.log('Success!', result);
      return true;
    } catch (e) {
      console.log(`Attempt ${i} failed:`, e.message);
      await new Promise(resolve => setTimeout(resolve, 10000));
    }
  }
  return false;
}

test().finally(() => prisma.$disconnect());
