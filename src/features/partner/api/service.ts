import { prisma } from '@/lib/prisma';
import type {
  PartnerDashboardMetrics,
  ReferralListItem,
  CommissionListItem,
  EarningsTimelinePoint,
  ReferralDeepDive,
  WorkoutActivityItem,
  ProgressLogItem
} from './types';
import { subDays } from 'date-fns';

export async function getPartnerDashboard(partnerUserId: string): Promise<PartnerDashboardMetrics> {
  const partner = await prisma.partner.findUnique({
    where: { userId: partnerUserId },
    include: {
      referrals: {
        include: {
          user: {
            select: {
              name: true,
              email: true,
              plan: true,
              createdAt: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      commissions: {
        include: {
          referral: {
            include: {
              user: {
                select: { name: true }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!partner) {
    throw new Error('Partner profile not found');
  }

  // Active clients count
  const activeClients = partner.referrals.filter((r) => r.status === 'ACTIVE').length;

  // Pending payout calculation
  const pendingPayout = partner.commissions
    .filter((c) => c.status === 'PENDING')
    .reduce((sum, c) => sum + c.amount, 0);

  // Group commissions by referral ID to compute total and paid commissions per referral
  const commissionMap = new Map<string, { total: number; paid: number }>();
  for (const c of partner.commissions) {
    const prev = commissionMap.get(c.referralId) || { total: 0, paid: 0 };
    commissionMap.set(c.referralId, {
      total: prev.total + c.amount,
      paid: prev.paid + (c.status === 'PAID' ? c.amount : 0)
    });
  }

  // Compile ReferralListItems
  const referrals: ReferralListItem[] = partner.referrals.map((r) => {
    const comms = commissionMap.get(r.id) || { total: 0, paid: 0 };
    return {
      id: r.id,
      userName: r.user.name || 'Unknown',
      userEmail: r.user.email,
      userPlan: r.user.plan,
      userJoinedAt: r.user.createdAt.toISOString(),
      status: r.status,
      totalCommission: Math.round(comms.total * 100) / 100,
      paidCommission: Math.round(comms.paid * 100) / 100,
      createdAt: r.createdAt.toISOString(),
      ltv: Math.round(r.ltv * 100) / 100,
      engagementScore: r.engagementScore,
      shareProgressConsent: r.shareProgressConsent
    };
  });

  // Compile CommissionListItems (take 12 most recent)
  const commissions: CommissionListItem[] = partner.commissions.slice(0, 12).map((c) => ({
    id: c.id,
    amount: Math.round(c.amount * 100) / 100,
    month: c.month,
    status: c.status,
    paidAt: c.paidAt ? c.paidAt.toISOString() : null,
    clientAmount: c.clientAmount ? Math.round(c.clientAmount * 100) / 100 : null,
    referralName: c.referral.user.name || 'Unknown'
  }));

  // Compile earnings timeline (last 6 months)
  const timelinePoints: Record<string, number> = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.toISOString().substring(0, 7);
    timelinePoints[m] = 0;
  }

  for (const c of partner.commissions) {
    if (timelinePoints[c.month] !== undefined) {
      timelinePoints[c.month] += c.amount;
    }
  }

  const earningsTimeline: EarningsTimelinePoint[] = Object.keys(timelinePoints).map((m) => ({
    month: m,
    amount: Math.round(timelinePoints[m] * 100) / 100
  }));

  return {
    totalReferrals: partner.totalReferrals,
    activeClients,
    totalEarned: Math.round(partner.totalEarned * 100) / 100,
    pendingPayout: Math.round(pendingPayout * 100) / 100,
    tier: partner.tier,
    commissionRate: partner.commissionRate,
    referralCode: partner.referralCode,
    nextTierReferralsNeeded: partner.nextTierReferralsNeeded,
    referrals,
    commissions,
    earningsTimeline
  };
}

export async function getReferralDeepDive(
  referralId: string,
  partnerUserId: string
): Promise<ReferralDeepDive> {
  const partner = await prisma.partner.findUnique({
    where: { userId: partnerUserId }
  });

  if (!partner) {
    throw new Error('Partner profile not found');
  }

  const referral = await prisma.referral.findUnique({
    where: { id: referralId },
    include: {
      user: {
        include: {
          profile: true
        }
      },
      commissions: {
        orderBy: { createdAt: 'desc' }
      }
    }
  });

  if (!referral) {
    throw new Error('Referral not found');
  }

  if (referral.partnerId !== partner.id) {
    throw new Error('Unauthorized access to referral data');
  }

  const clientUserId = referral.userId;
  const thirtyDaysAgo = subDays(new Date(), 30);

  // 1. Calculate workouts logged in last 30 days
  const workoutsLogged30Days = await prisma.trainingSession.count({
    where: {
      userId: clientUserId,
      status: 'COMPLETED',
      completedAt: { gte: thirtyDaysAgo }
    }
  });

  // 2. Calculate progress logs in last 30 days
  const progressLogs30Days = await prisma.progressLog.count({
    where: {
      userId: clientUserId,
      loggedAt: { gte: thirtyDaysAgo }
    }
  });

  // 3. Compute engagement score
  const rawEngagement = workoutsLogged30Days * 5 + progressLogs30Days * 2;
  const engagementScore = Math.min(100, rawEngagement);

  // Sync engagement score back to database
  if (engagementScore !== referral.engagementScore) {
    await prisma.referral.update({
      where: { id: referralId },
      data: { engagementScore }
    });
  }

  // 4. Anonymized workout streak
  const anonymizedWorkoutStreak = referral.user.profile?.currentStreak || 0;

  // 5. Anonymized weight delta (weight change over 30 days)
  let anonymizedWeightDelta: number | null = null;
  const logs30Days = await prisma.progressLog.findMany({
    where: {
      userId: clientUserId,
      loggedAt: { gte: thirtyDaysAgo },
      weightKg: { not: null }
    },
    orderBy: { loggedAt: 'asc' }
  });

  if (logs30Days.length >= 2) {
    const firstWeight = logs30Days[0].weightKg || 0;
    const lastWeight = logs30Days[logs30Days.length - 1].weightKg || 0;
    anonymizedWeightDelta = Math.round((lastWeight - firstWeight) * 10) / 10;
  }

  // 6. Detailed workout activity list if consented
  let workouts: WorkoutActivityItem[] = [];
  if (referral.shareProgressConsent) {
    const dbWorkouts = await prisma.trainingSession.findMany({
      where: { userId: clientUserId },
      orderBy: { scheduledDate: 'desc' },
      take: 10
    });
    workouts = dbWorkouts.map((w) => ({
      id: w.id,
      sessionType: w.sessionType,
      durationMin: w.durationMinActual || w.durationMin,
      completedAt: w.completedAt ? w.completedAt.toISOString() : '',
      status: w.status
    }));
  }

  // 7. Detailed progress log list if consented
  let logs: ProgressLogItem[] = [];
  if (referral.shareProgressConsent) {
    const dbLogs = await prisma.progressLog.findMany({
      where: { userId: clientUserId },
      orderBy: { loggedAt: 'desc' },
      take: 10
    });
    logs = dbLogs.map((l) => ({
      id: l.id,
      loggedAt: l.loggedAt.toISOString(),
      weightKg: l.weightKg,
      energyLevel: l.energyLevel,
      steps: l.steps
    }));
  }

  // 8. Referral specific earnings timeline (last 6 months)
  const timelinePoints: Record<string, number> = {};
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.toISOString().substring(0, 7);
    timelinePoints[m] = 0;
  }

  for (const c of referral.commissions) {
    if (timelinePoints[c.month] !== undefined) {
      timelinePoints[c.month] += c.amount;
    }
  }

  const earningsTimeline: EarningsTimelinePoint[] = Object.keys(timelinePoints).map((m) => ({
    month: m,
    amount: Math.round(timelinePoints[m] * 100) / 100
  }));

  return {
    id: referral.id,
    userName: referral.user.name || 'Unknown',
    userEmail: referral.user.email,
    userPlan: referral.user.plan,
    userJoinedAt: referral.user.createdAt.toISOString(),
    status: referral.status,
    ltv: Math.round(referral.ltv * 100) / 100,
    engagementScore,
    shareProgressConsent: referral.shareProgressConsent,
    workoutsLogged30Days,
    progressLogs30Days,
    lastActiveAt: referral.lastActiveAt ? referral.lastActiveAt.toISOString() : null,
    churnedAt: referral.churnedAt ? referral.churnedAt.toISOString() : null,
    earningsTimeline,
    anonymizedWorkoutStreak,
    anonymizedWeightDelta,
    workouts,
    logs
  };
}
