/**
 * Advanced Partnership Program
 * Features: Application flow, admin approval, custom codes, tier management
 */

import { prisma } from '@/lib/prisma';
import { CommissionStatus, ReferralStatus, PartnerTier as PrismaPartnerTier } from '@prisma/client';

export type PartnerTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface PartnerTierConfig {
  tier: PartnerTier;
  commissionRate: number;
  monthlyTarget: number;
  payoutFrequency: 'weekly' | 'biweekly' | 'monthly';
  features: string[];
}

export const PARTNER_TIERS: Record<PartnerTier, PartnerTierConfig> = {
  BRONZE: {
    tier: 'BRONZE',
    commissionRate: 0.15,
    monthlyTarget: 0,
    payoutFrequency: 'monthly',
    features: ['Basic dashboard', 'Referral link', 'Monthly payouts']
  },
  SILVER: {
    tier: 'SILVER',
    commissionRate: 0.2,
    monthlyTarget: 10,
    payoutFrequency: 'biweekly',
    features: ['Advanced analytics', 'Custom landing page', 'Bi-weekly payouts', 'Marketing assets']
  },
  GOLD: {
    tier: 'GOLD',
    commissionRate: 0.25,
    monthlyTarget: 50,
    payoutFrequency: 'weekly',
    features: [
      'White-label assets',
      'API access',
      'Weekly payouts',
      'Dedicated support',
      'Custom branding'
    ]
  },
  PLATINUM: {
    tier: 'PLATINUM',
    commissionRate: 0.3,
    monthlyTarget: 200,
    payoutFrequency: 'weekly',
    features: [
      'White-label platform',
      'Dedicated account manager',
      'Daily payouts',
      'Custom integrations',
      'Priority support'
    ]
  }
};

export interface PartnerApplicationInput {
  fullName: string;
  email: string;
  socialMediaHandles?: {
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
    blog?: string;
  };
  promotionChannels: string[];
  audienceDemographics: {
    size: number;
    ageRange: string;
    interests: string[];
    location: string;
  };
  mediaKit?: string;
  description: string;
}

export interface PartnerApplicationReview {
  applicationId: string;
  adminId: string;
  status: 'approved' | 'rejected';
  tier: PartnerTier;
  commissionRate: number;
  customReferralCode: string;
  customBrandingAssets?: {
    logoUrl?: string;
    brandColor?: string;
    landingPageTemplate?: string;
  };
  monthlyTarget?: number;
  notes: string;
}

/** Submit partnership application */
export async function submitPartnershipApplication(userId: string, input: PartnerApplicationInput) {
  const existingPartner = await prisma.partner.findFirst({ where: { userId } });
  if (existingPartner) throw new Error('User already has a partner account');

  const application = await prisma.partnerApplication.create({
    data: {
      userId,
      fullName: input.fullName,
      email: input.email,
      socialMediaHandles: input.socialMediaHandles ?? {},
      promotionChannels: input.promotionChannels,
      audienceDemographics: input.audienceDemographics,
      mediaKitUrl: input.mediaKit,
      description: input.description,
      status: 'pending'
    }
  });

  await notifyAdminsOfNewApplication(application.id);
  return application;
}

/** Get pending applications for admin review */
export async function getPendingApplications(limit = 20, offset = 0) {
  const [applications, total] = await Promise.all([
    prisma.partnerApplication.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'desc' },
      skip: offset,
      take: limit,
      include: { user: { select: { id: true, email: true, name: true } } }
    }),
    prisma.partnerApplication.count({ where: { status: 'pending' } })
  ]);
  return { applications, total };
}

/** Admin approves partnership application */
export async function approvePartnershipApplication(
  applicationId: string,
  adminId: string,
  review: PartnerApplicationReview
) {
  const application = await prisma.partnerApplication.findUnique({ where: { id: applicationId } });
  if (!application) throw new Error('Application not found');

  const existingCode = await prisma.partner.findFirst({
    where: { referralCode: review.customReferralCode }
  });
  if (existingCode) throw new Error('Referral code already in use');

  const partner = await prisma.partner.create({
    data: {
      userId: application.userId,
      name: application.fullName,
      email: application.email,
      referralCode: review.customReferralCode,
      tier: review.tier as PrismaPartnerTier,
      commissionRate: review.commissionRate,
      monthlyTarget: review.monthlyTarget ?? PARTNER_TIERS[review.tier].monthlyTarget,
      payoutMethod: 'chapa',
      customBrandingAssets: review.customBrandingAssets ?? {}
    }
  });

  await prisma.partnerApplication.update({
    where: { id: applicationId },
    data: {
      status: 'approved',
      reviewedAt: new Date(),
      reviewedBy: adminId,
      reviewNotes: review.notes
    }
  });

  await sendPartnerApprovalEmail(application.email, partner.referralCode);
  return partner;
}

/** Admin rejects partnership application */
export async function rejectPartnershipApplication(
  applicationId: string,
  adminId: string,
  reason: string
) {
  const application = await prisma.partnerApplication.findUnique({ where: { id: applicationId } });
  if (!application) throw new Error('Application not found');

  await prisma.partnerApplication.update({
    where: { id: applicationId },
    data: { status: 'rejected', reviewedAt: new Date(), reviewedBy: adminId, reviewNotes: reason }
  });

  await sendPartnerRejectionEmail(application.email, reason);
}

/** Generate unique referral code */
export function generateReferralCode(partnerName: string): string {
  const sanitized = partnerName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .substring(0, 10);
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${sanitized}_${random}`;
}

/** Get partner dashboard stats */
export async function getPartnerDashboardStats(partnerId: string) {
  const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
  if (!partner) throw new Error('Partner not found');

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const currentMonth = new Date().toISOString().substring(0, 7);

  const [referrals, commissions, clicks] = await Promise.all([
    prisma.referral.findMany({ where: { partnerId, createdAt: { gte: startOfMonth } } }),
    prisma.commission.findMany({ where: { partnerId, month: currentMonth } }),
    prisma.referralClick.count({ where: { partnerId, createdAt: { gte: startOfMonth } } })
  ]);

  type Commission = (typeof commissions)[number];
  type Referral = (typeof referrals)[number];

  const totalCommission = commissions.reduce((s: number, c: Commission) => s + c.amount, 0);
  const pendingCommission = commissions
    .filter((c: Commission) => c.status === CommissionStatus.PENDING)
    .reduce((s: number, c: Commission) => s + c.amount, 0);
  const paidCommission = commissions
    .filter((c: Commission) => c.status === CommissionStatus.PAID)
    .reduce((s: number, c: Commission) => s + c.amount, 0);
  const conversionRate = clicks > 0 ? (referrals.length / clicks) * 100 : 0;

  return {
    partner,
    monthlyStats: {
      referrals: referrals.length,
      conversions: referrals.filter((r: Referral) => r.status === ReferralStatus.ACTIVE).length,
      clicks,
      conversionRate: Math.round(conversionRate * 100) / 100,
      totalCommission,
      pendingCommission,
      paidCommission
    },
    tierInfo: PARTNER_TIERS[partner.tier as PartnerTier],
    nextTierTarget:
      partner.monthlyTarget ?? PARTNER_TIERS[partner.tier as PartnerTier].monthlyTarget
  };
}

/** Track referral click */
export async function trackReferralClick(
  referralCode: string,
  sourceUrl: string,
  userAgent = '',
  ipAddress = ''
) {
  const partner = await prisma.partner.findFirst({ where: { referralCode } });
  if (!partner) throw new Error('Invalid referral code');

  await prisma.referralClick.create({
    data: { partnerId: partner.id, sourceUrl, userAgent, ipAddress }
  });

  return partner;
}

/** Record referral conversion */
export async function recordReferralConversion(
  referralCode: string,
  userId: string,
  subscriptionAmount: number
) {
  const partner = await prisma.partner.findFirst({ where: { referralCode } });
  if (!partner) throw new Error('Invalid referral code');

  const referral = await prisma.referral.findFirst({ where: { partnerId: partner.id, userId } });

  if (referral) {
    await prisma.referral.update({
      where: { id: referral.id },
      data: { status: ReferralStatus.ACTIVE }
    });
  }

  const commission = subscriptionAmount * partner.commissionRate;
  const currentMonth = new Date().toISOString().substring(0, 7);

  await prisma.commission.create({
    data: {
      partnerId: partner.id,
      referralId: referral?.id ?? '',
      amount: commission,
      amountCents: Math.round(commission * 100),
      month: currentMonth,
      status: CommissionStatus.PENDING
    }
  });

  await prisma.partner.update({
    where: { id: partner.id },
    data: { totalReferrals: { increment: 1 }, totalEarned: { increment: commission } }
  });

  return { commission, partner };
}

/** Process partner payouts for a given month */
export async function processPartnerPayouts(month: string) {
  const partners = await prisma.partner.findMany({
    where: { commissions: { some: { month, status: CommissionStatus.PENDING } } },
    include: { commissions: { where: { month, status: CommissionStatus.PENDING } } }
  });

  for (const partner of partners) {
    const totalAmount = partner.commissions.reduce((s, c) => s + c.amount, 0);
    try {
      if (partner.payoutMethod === 'chapa') {
        await processChapaPayout(partner, totalAmount);
      } else {
        console.log(`[Partnership] Payout: ${totalAmount} to ${partner.name}`);
      }

      await prisma.commission.updateMany({
        where: { partnerId: partner.id, month, status: CommissionStatus.PENDING },
        data: { status: CommissionStatus.PAID, paidAt: new Date() }
      });
    } catch (error) {
      console.error(`[Partnership] Payout failed for partner ${partner.id}:`, error);
    }
  }
}

async function processChapaPayout(partner: any, amount: number) {
  const chapaApiKey = process.env.CHAPA_API_KEY;
  if (!chapaApiKey) throw new Error('Chapa API key not configured');

  const response = await fetch('https://api.chapa.co/v1/transfers', {
    method: 'POST',
    headers: { Authorization: `Bearer ${chapaApiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      account_number: partner.payoutDetails?.accountNumber,
      amount,
      currency: 'ETB',
      narration: 'FitLife AI Partner Commission'
    })
  });

  if (!response.ok) throw new Error(`Chapa payout failed: ${response.statusText}`);
}

/** Get partner referral history */
export async function getPartnerReferralHistory(partnerId: string, limit = 50) {
  return prisma.referral.findMany({
    where: { partnerId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { user: { select: { id: true, email: true, name: true } } }
  });
}

/** Update partner tier based on monthly performance */
export async function updatePartnerTierIfEligible(partnerId: string) {
  const partner = await prisma.partner.findUnique({ where: { id: partnerId } });
  if (!partner) return;

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const monthlyReferrals = await prisma.referral.count({
    where: { partnerId, status: ReferralStatus.ACTIVE, createdAt: { gte: startOfMonth } }
  });

  let newTier: PartnerTier = 'BRONZE';
  if (monthlyReferrals >= 200) newTier = 'PLATINUM';
  else if (monthlyReferrals >= 50) newTier = 'GOLD';
  else if (monthlyReferrals >= 10) newTier = 'SILVER';

  if (newTier !== partner.tier) {
    const tierConfig = PARTNER_TIERS[newTier];
    await prisma.partner.update({
      where: { id: partnerId },
      data: { tier: newTier as PrismaPartnerTier, commissionRate: tierConfig.commissionRate }
    });
    await sendPartnerTierUpgradeEmail(partner.name, newTier);
  }
}

async function notifyAdminsOfNewApplication(applicationId: string) {
  console.log(`[Partnership] New application: ${applicationId}`);
}

async function sendPartnerApprovalEmail(email: string, referralCode: string) {
  console.log(`[Partnership] Approval email → ${email}, code: ${referralCode}`);
}

async function sendPartnerRejectionEmail(email: string, reason: string) {
  console.log(`[Partnership] Rejection email → ${email}: ${reason}`);
}

async function sendPartnerTierUpgradeEmail(name: string, newTier: PartnerTier) {
  console.log(`[Partnership] Tier upgrade email → ${name}: ${newTier}`);
}
