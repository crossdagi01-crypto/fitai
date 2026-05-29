const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = 'crossdagi@gmail.com';
  const plainPassword = 'Dagi1431';
  const hashedPassword = await bcrypt.hash(plainPassword, 12);

  // Update password and ensure role is ADMIN
  const updatedUser = await prisma.user.update({
    where: { email },
    data: {
      password: hashedPassword,
      role: 'ADMIN'
    }
  });
  console.log('Updated user password & role:', { id: updatedUser.id, email: updatedUser.email, role: updatedUser.role });

  // Remove other user crossdagi01@gmail.com
  const otherEmail = 'crossdagi01@gmail.com';
  const otherUser = await prisma.user.findUnique({ where: { email: otherEmail } });
  if (otherUser) {
    console.log('Found other user:', otherEmail, 'Deleting...');
    await prisma.user.delete({ where: { id: otherUser.id } });
    console.log('Successfully deleted other user.');
  } else {
    console.log('Other user does not exist.');
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
