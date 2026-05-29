const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  console.log("All DB Users:");
  console.log(users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    plan: u.plan
  })));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
