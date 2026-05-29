import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('--- Inspecting SystemPromptTemplate ---');
  try {
    const count = await prisma.systemPromptTemplate.count();
    console.log('Total SystemPromptTemplate rows:', count);

    const first = await prisma.systemPromptTemplate.findFirst();
    if (first) {
      console.log('Keys of first prompt record:', Object.keys(first));
      console.log('First prompt record details:', JSON.stringify(first, null, 2));
    } else {
      console.log('No system prompt records found.');
    }
  } catch (err: any) {
    console.error('Error reading SystemPromptTemplate:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
