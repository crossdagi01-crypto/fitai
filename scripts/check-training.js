const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const activeProgram = await prisma.trainingProgram.findFirst({
    where: { status: 'active' },
    select: {
      id: true,
      name: true,
      goal: true,
      totalWeeks: true,
      daysPerWeek: true,
      createdAt: true
    }
  });
  console.log('ACTIVE PROGRAM:', JSON.stringify(activeProgram, null, 2));
  
  const allPrograms = await prisma.trainingProgram.findMany({
    select: {
      id: true,
      name: true,
      status: true,
      createdAt: true
    }
  });
  console.log('ALL PROGRAMS:', JSON.stringify(allPrograms, null, 2));
  
  await prisma.$disconnect();
}

main().catch(console.error);
