// Test DB using direct connection (session mode, port 5432) bypassing pooler
const { PrismaClient } = require('@prisma/client');

const directUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
console.log('Testing direct connection...');
console.log('URL (masked):', directUrl?.replace(/:([^:@]+)@/, ':***@'));

const prisma = new PrismaClient({
  datasources: {
    db: { url: directUrl }
  }
});

async function main() {
  try {
    const result = await prisma.$queryRaw`SELECT current_user, current_database(), version()`;
    console.log('✅ Connected!', result);

    // List users
    const users = await prisma.user.findMany({
      take: 5,
      select: { email: true, name: true, role: true }
    });
    console.log('Users in DB:', users);
    return true;
  } catch (e) {
    console.error('❌ Failed:', e.message?.slice(0, 300));
    return false;
  } finally {
    await prisma.$disconnect();
  }
}

main();
