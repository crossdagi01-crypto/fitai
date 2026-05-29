import { prisma } from '../src/lib/prisma';

async function main() {
  const users = await prisma.user.findMany({ 
    select: { id: true, email: true, walletBalance: true, role: true, plan: true } 
  });
  console.log('USERS:', JSON.stringify(users, null, 2));
  
  const events = await prisma.subscriptionEvent.findMany({ 
    orderBy: { createdAt: 'desc' }, take: 10 
  });
  console.log('EVENTS:', JSON.stringify(events, null, 2));
  
  const processed = await prisma.processedWebhookEvent.findMany({ take: 5 });
  console.log('PROCESSED WEBHOOKS:', JSON.stringify(processed, null, 2));

  await prisma.$disconnect();
}

main().catch(console.error);
