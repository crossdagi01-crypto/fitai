import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

const prisma = new PrismaClient();

async function main() {
  const email = 'crossdagifx1@gmail.com';
  console.log(`Checking user with email: ${email}...`);
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      partner: {
        include: {
          referrals: true,
          commissions: true,
          payouts: true
        }
      },
      partnerApplications: true
    }
  });

  if (!user) {
    console.error('User not found!');
    process.exit(1);
  }

  console.log('User details:');
  console.log(`- ID: ${user.id}`);
  console.log(`- Name: ${user.name}`);
  console.log(`- Role: ${user.role}`);
  console.log(`- Partner record:`, user.partner ? {
    id: user.partner.id,
    referralCode: user.partner.referralCode,
    tier: user.partner.tier,
    commissionRate: user.partner.commissionRate,
    totalReferrals: user.partner.totalReferrals,
    totalEarned: user.partner.totalEarned,
    referralsCount: user.partner.referrals.length,
    commissionsCount: user.partner.commissions.length,
    payoutsCount: user.partner.payouts.length
  } : 'NONE');

  console.log(`- Partner Applications:`, user.partnerApplications);
}

main().catch(console.error).finally(() => prisma.$disconnect());
