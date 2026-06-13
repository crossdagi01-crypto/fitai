import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

async function main() {
  console.log('Updating daga\'s meal plan status to APPROVED...');

  const user = await prisma.user.findFirst({
    where: { email: 'crossdagi01@gmail.com' },
    include: {
      mealPlans: {
        where: { status: { not: 'ARCHIVED' } },
        orderBy: { createdAt: 'desc' },
        take: 1
      }
    }
  });

  if (!user || user.mealPlans.length === 0) {
    console.log('User or active meal plan not found');
    return;
  }

  const plan = user.mealPlans[0];
  await prisma.mealPlan.update({
    where: { id: plan.id },
    data: { status: 'APPROVED' }
  });

  console.log(`Meal plan ${plan.id} status updated to APPROVED.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
