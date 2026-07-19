const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const email = 'crossdagi@gmail.com';
  console.log(`Promoting ${email} to ADMIN...`);
  
  // Let's find the user first
  const user = await prisma.user.findUnique({
    where: { email }
  });
  
  if (!user) {
    console.error(`User with email ${email} not found.`);
    // Let's list some users to see what emails exist
    const users = await prisma.user.findMany({
      take: 10,
      select: { email: true, name: true, role: true }
    });
    console.log('Existing users in DB:', users);
    return;
  }
  
  console.log('Found user:', user);
  
  const updated = await prisma.user.update({
    where: { email },
    data: { role: 'ADMIN' }
  });
  
  console.log('Successfully updated user role:', updated);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
