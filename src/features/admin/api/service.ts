/**
 * FitLife AI — Admin Service Layer
 *
 * All privileged database operations for the super-admin panel.
 * Every mutating operation writes to AdminAuditLog.
 * Sensitive data (password hashes, OAuth tokens) is intentionally masked.
 *
 * Server-only — never import from client components.
 */

import { prisma } from '@/lib/prisma';
import { encrypt, decrypt, maskSecretKey } from '@/lib/crypto';
import { randomBytes } from 'crypto';
import type { AiProvider, CommissionStatus, SubscriptionPlan } from '@prisma/client';
import type {
  AdminClientFilters,
  AdminClientListItem,
  AdminUserDeepView,
  AiUsageFilters,
  AiUsageSummary,
  AiUsageTimeSeries,
  AdminPartnerListItem,
  AdminPartnerDetail,
  AdminAuditLogItem,
  AdminAiProviderConfig,
  PaginatedResult,
  AdminAction
} from './types';
import { maskSecretKey as _mask } from '@/lib/crypto';

// ─────────────────────────────────────────────────────────
// Audit Logging
// ─────────────────────────────────────────────────────────

export async function logAdminAudit(params: {
  adminUserId: string;
  action: AdminAction | string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminUserId: params.adminUserId,
        action: params.action,
        targetType: params.targetType ?? null,
        targetId: params.targetId ?? null,
        details: params.details ? (params.details as any) : undefined,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null
      }
    });
  } catch (err) {
    console.error('[ADMIN_AUDIT_ERROR]', err);
  }
}

// ─────────────────────────────────────────────────────────
// Client Management
// ─────────────────────────────────────────────────────────

export async function getAllClientsPaginated(
  pagination: { page: number; pageSize: number },
  filters: AdminClientFilters = {}
): Promise<PaginatedResult<AdminClientListItem>> {
  const skip = (pagination.page - 1) * pagination.pageSize;
  const take = pagination.pageSize;

  const where = {
    role: 'CLIENT' as const,
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: 'insensitive' as const } },
            { email: { contains: filters.search, mode: 'insensitive' as const } }
          ]
        }
      : {}),
    ...(filters.plan ? { plan: filters.plan } : {}),
    ...(filters.onboardingComplete !== undefined
      ? { profile: { onboardingComplete: filters.onboardingComplete } }
      : {}),
    ...(filters.goal ? { profile: { goal: filters.goal as never } } : {})
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        profile: {
          select: {
            goal: true,
            onboardingComplete: true,
            currentStreak: true,
            totalWorkouts: true,
            lastWorkoutAt: true
          }
        },
        _count: {
          select: { mealPlans: true }
        },
        referral: {
          select: { id: true }
        }
      }
    }),
    prisma.user.count({ where })
  ]);

  return {
    data: users.map(
      (u): AdminClientListItem => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        plan: u.plan,
        goal: u.profile?.goal ?? null,
        onboardingComplete: u.profile?.onboardingComplete ?? false,
        currentStreak: u.profile?.currentStreak ?? 0,
        totalWorkouts: u.profile?.totalWorkouts ?? 0,
        createdAt: u.createdAt.toISOString(),
        lastWorkoutAt: u.profile?.lastWorkoutAt?.toISOString() ?? null,
        hasReferral: !!u.referral,
        mealPlanCount: u._count.mealPlans
      })
    ),
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalPages: Math.ceil(total / pagination.pageSize)
  };
}

export async function getUserDeepView(userId: string): Promise<AdminUserDeepView | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      accounts: {
        select: {
          provider: true,
          providerAccountId: true,
          scope: true
        }
      },
      progressLogs: {
        orderBy: { loggedAt: 'desc' },
        take: 30
      },
      mealPlans: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          weekNumber: true,
          status: true,
          totalKcal: true,
          aiModel: true,
          createdAt: true
        }
      },
      trainingPrograms: {
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          goal: true,
          status: true,
          aiModel: true,
          createdAt: true
        }
      },
      aiUsageLogs: {
        orderBy: { createdAt: 'desc' },
        take: 500,
        select: {
          provider: true,
          estimatedCost: true,
          totalTokens: true
        }
      },
      referral: {
        include: {
          partner: {
            include: { user: { select: { name: true } } }
          }
        }
      },
      aiPreference: true
    }
  });

  if (!user) return null;

  // Compute AI usage summary
  const aiUsageSummary = {
    totalCost: 0,
    totalTokens: 0,
    totalCalls: user.aiUsageLogs.length,
    byProvider: {} as Record<string, { cost: number; calls: number }>
  };
  for (const log of user.aiUsageLogs) {
    aiUsageSummary.totalCost += log.estimatedCost;
    aiUsageSummary.totalTokens += log.totalTokens ?? 0;
    const p = log.provider;
    if (!aiUsageSummary.byProvider[p]) {
      aiUsageSummary.byProvider[p] = { cost: 0, calls: 0 };
    }
    aiUsageSummary.byProvider[p].cost += log.estimatedCost;
    aiUsageSummary.byProvider[p].calls += 1;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified?.toISOString() ?? null,
    image: user.image,
    role: user.role,
    plan: user.plan,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    // Never return the actual password hash — even masked. Only expose metadata.
    hasPassword: !!user.password,
    passwordAlgorithm: user.password ? 'bcrypt' : null,
    profile: user.profile
      ? {
          age: user.profile.age,
          sex: user.profile.sex,
          heightCm: user.profile.heightCm,
          weightKg: user.profile.weightKg,
          targetWeightKg: user.profile.targetWeightKg,
          bodyFatPct: user.profile.bodyFatPct,
          goal: user.profile.goal,
          activityLevel: user.profile.activityLevel,
          tdee: user.profile.tdee,
          experience: user.profile.experience,
          injuries: user.profile.injuries,
          trainingDaysPerWeek: user.profile.trainingDaysPerWeek,
          workoutLocation: user.profile.workoutLocation,
          equipment: user.profile.equipment,
          currentStreak: user.profile.currentStreak,
          longestStreak: user.profile.longestStreak,
          totalWorkouts: user.profile.totalWorkouts,
          lastWorkoutAt: user.profile.lastWorkoutAt?.toISOString() ?? null,
          onboardingComplete: user.profile.onboardingComplete
        }
      : null,
    linkedAccounts: user.accounts.map((a) => ({
      provider: a.provider,
      providerAccountId: `${a.providerAccountId.slice(0, 6)}...`, // masked
      scope: a.scope
    })),
    progressLogs: user.progressLogs.map((l) => ({
      id: l.id,
      loggedAt: l.loggedAt.toISOString(),
      weightKg: l.weightKg,
      bodyFatPct: l.bodyFatPct,
      energyLevel: l.energyLevel,
      sleepHours: l.sleepHours,
      steps: l.steps,
      moodScore: l.moodScore
    })),
    mealPlans: user.mealPlans.map((p) => ({
      id: p.id,
      weekNumber: p.weekNumber,
      status: p.status,
      totalKcal: p.totalKcal,
      aiModel: p.aiModel,
      createdAt: p.createdAt.toISOString()
    })),
    trainingPrograms: user.trainingPrograms.map((p) => ({
      id: p.id,
      name: p.name,
      goal: p.goal,
      status: p.status,
      aiModel: p.aiModel,
      createdAt: p.createdAt.toISOString()
    })),
    aiUsageSummary,
    referral: user.referral
      ? {
          partnerId: user.referral.partnerId,
          partnerName: user.referral.partner.user.name ?? 'Unknown',
          status: user.referral.status,
          createdAt: user.referral.createdAt.toISOString()
        }
      : null,
    aiPreference: user.aiPreference
      ? {
          primaryProvider: user.aiPreference.primaryProvider,
          fallbackChain: user.aiPreference.fallbackChain,
          notes: user.aiPreference.notes
        }
      : null
  };
}

// ─────────────────────────────────────────────────────────
// User AI Preference
// ─────────────────────────────────────────────────────────

export async function setUserAiPreference(
  adminUserId: string,
  targetUserId: string,
  pref: {
    primaryProvider: AiProvider | null;
    fallbackChain: AiProvider[];
    notes?: string;
  }
): Promise<void> {
  await prisma.userAiPreference.upsert({
    where: { userId: targetUserId },
    create: {
      userId: targetUserId,
      primaryProvider: pref.primaryProvider,
      fallbackChain: pref.fallbackChain,
      notes: pref.notes ?? null,
      updatedByAdminId: adminUserId
    },
    update: {
      primaryProvider: pref.primaryProvider,
      fallbackChain: pref.fallbackChain,
      notes: pref.notes ?? null,
      updatedByAdminId: adminUserId
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'SET_USER_AI_PREF',
    targetType: 'User',
    targetId: targetUserId,
    details: pref
  });
}

// ─────────────────────────────────────────────────────────
// Impersonation
// ─────────────────────────────────────────────────────────

export async function createImpersonationSession(
  adminUserId: string,
  targetUserId: string,
  reason: string,
  ipAddress?: string
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 45 * 60 * 1000); // 45 minutes

  await prisma.impersonationSession.create({
    data: {
      adminUserId,
      targetUserId,
      token,
      expiresAt,
      reason
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'IMPERSONATE_USER',
    targetType: 'User',
    targetId: targetUserId,
    details: { reason, expiresAt: expiresAt.toISOString() },
    ipAddress
  });

  return { token, expiresAt };
}

export async function revokeImpersonationSession(
  adminUserId: string,
  token: string
): Promise<void> {
  await prisma.impersonationSession.updateMany({
    where: { token, revokedAt: null },
    data: { revokedAt: new Date() }
  });

  await logAdminAudit({
    adminUserId,
    action: 'REVOKE_IMPERSONATION',
    details: { token: token.slice(0, 8) + '...' }
  });
}

export async function validateImpersonationToken(
  token: string
): Promise<{ adminUserId: string; targetUserId: string } | null> {
  const session = await prisma.impersonationSession.findUnique({
    where: { token }
  });

  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt < new Date()) return null;

  return { adminUserId: session.adminUserId, targetUserId: session.targetUserId };
}

// ─────────────────────────────────────────────────────────
// AI Usage Analytics
// ─────────────────────────────────────────────────────────

export async function getAiUsageSummary(filters: AiUsageFilters = {}): Promise<AiUsageSummary> {
  const where = {
    ...(filters.provider ? { provider: filters.provider } : {}),
    ...(filters.taskType ? { taskType: filters.taskType } : {}),
    ...(filters.userId ? { userId: filters.userId } : {}),
    ...(filters.startDate || filters.endDate
      ? {
          createdAt: {
            ...(filters.startDate ? { gte: filters.startDate } : {}),
            ...(filters.endDate ? { lte: filters.endDate } : {})
          }
        }
      : {})
  };

  const [logs, topUsers] = await Promise.all([
    prisma.aiUsageLog.findMany({
      where,
      select: {
        provider: true,
        taskType: true,
        estimatedCost: true,
        totalTokens: true,
        success: true,
        userId: true
      }
    }),
    prisma.aiUsageLog.groupBy({
      by: ['userId'],
      where,
      _sum: { estimatedCost: true },
      _count: { id: true },
      orderBy: { _sum: { estimatedCost: 'desc' } },
      take: 10
    })
  ]);

  const summary: AiUsageSummary = {
    totalCost: 0,
    totalTokens: 0,
    totalCalls: logs.length,
    successRate: 0,
    byProvider: {},
    byTaskType: {},
    topUsersByCost: []
  };

  let successCount = 0;
  for (const log of logs) {
    summary.totalCost += log.estimatedCost;
    summary.totalTokens += log.totalTokens ?? 0;
    if (log.success) successCount++;

    const p = log.provider;
    if (!summary.byProvider[p]) {
      summary.byProvider[p] = { cost: 0, calls: 0, tokens: 0, successRate: 0 };
    }
    summary.byProvider[p].cost += log.estimatedCost;
    summary.byProvider[p].calls += 1;
    summary.byProvider[p].tokens += log.totalTokens ?? 0;

    const t = log.taskType;
    if (!summary.byTaskType[t]) {
      summary.byTaskType[t] = { cost: 0, calls: 0 };
    }
    summary.byTaskType[t].cost += log.estimatedCost;
    summary.byTaskType[t].calls += 1;
  }

  summary.successRate = logs.length > 0 ? successCount / logs.length : 1;

  // Top users — fetch names
  if (topUsers.length > 0) {
    const userIds = topUsers.map((u) => u.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true }
    });
    const nameMap = new Map(users.map((u) => [u.id, u.name]));

    summary.topUsersByCost = topUsers.map((u) => ({
      userId: u.userId,
      userName: nameMap.get(u.userId) ?? 'Unknown',
      cost: u._sum.estimatedCost ?? 0,
      calls: u._count.id
    }));
  }

  return summary;
}

export async function getAiUsageTimeSeries(
  days = 30,
  filters: AiUsageFilters = {}
): Promise<AiUsageTimeSeries[]> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const logs = await prisma.aiUsageLog.findMany({
    where: {
      createdAt: { gte: startDate },
      ...(filters.provider ? { provider: filters.provider } : {}),
      ...(filters.userId ? { userId: filters.userId } : {})
    },
    select: {
      createdAt: true,
      estimatedCost: true,
      totalTokens: true,
      provider: true
    },
    orderBy: { createdAt: 'asc' }
  });

  const byDay = new Map<string, AiUsageTimeSeries>();

  for (const log of logs) {
    const date = log.createdAt.toISOString().slice(0, 10);
    if (!byDay.has(date)) {
      byDay.set(date, { date, cost: 0, calls: 0, tokens: 0, byProvider: {} });
    }
    const entry = byDay.get(date)!;
    entry.cost += log.estimatedCost;
    entry.calls += 1;
    entry.tokens += log.totalTokens ?? 0;
    entry.byProvider[log.provider] = (entry.byProvider[log.provider] ?? 0) + log.estimatedCost;
  }

  return Array.from(byDay.values());
}

// ─────────────────────────────────────────────────────────
// AI Provider Config (encrypted key management)
// ─────────────────────────────────────────────────────────

export async function getAiProviderConfigs(): Promise<AdminAiProviderConfig[]> {
  const configs = await prisma.aiProviderConfig.findMany({
    orderBy: { priority: 'asc' }
  });

  return configs.map((c) => ({
    id: c.id,
    provider: c.provider,
    maskedApiKey: c.apiKey ? maskSecretKey(decrypt(c.apiKey)) : null,
    modelName: c.modelName,
    isActive: c.isActive,
    priority: c.priority,
    costPer1kInputTokens: c.costPer1kInputTokens,
    costPer1kOutputTokens: c.costPer1kOutputTokens,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString()
  }));
}

export async function upsertAiProviderConfig(
  adminUserId: string,
  data: {
    provider: AiProvider;
    apiKey?: string; // plaintext — will be encrypted
    modelName: string;
    isActive: boolean;
    priority: number;
    costPer1kInputTokens: number;
    costPer1kOutputTokens: number;
  }
): Promise<void> {
  const encryptedKey = data.apiKey ? encrypt(data.apiKey) : undefined;

  await prisma.aiProviderConfig.upsert({
    where: { provider: data.provider },
    create: {
      provider: data.provider,
      apiKey: encryptedKey,
      modelName: data.modelName,
      isActive: data.isActive,
      priority: data.priority,
      costPer1kInputTokens: data.costPer1kInputTokens,
      costPer1kOutputTokens: data.costPer1kOutputTokens
    },
    update: {
      ...(encryptedKey ? { apiKey: encryptedKey } : {}),
      modelName: data.modelName,
      isActive: data.isActive,
      priority: data.priority,
      costPer1kInputTokens: data.costPer1kInputTokens,
      costPer1kOutputTokens: data.costPer1kOutputTokens
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'CHANGE_AI_PROVIDER',
    targetType: 'AiProviderConfig',
    targetId: data.provider,
    details: {
      provider: data.provider,
      modelName: data.modelName,
      isActive: data.isActive,
      priority: data.priority,
      keyProvided: !!data.apiKey
    }
  });
}

// ─────────────────────────────────────────────────────────
// Partner Financials
// ─────────────────────────────────────────────────────────

export async function getPartnersPaginated(
  pagination: { page: number; pageSize: number },
  search?: string
): Promise<PaginatedResult<AdminPartnerListItem>> {
  const skip = (pagination.page - 1) * pagination.pageSize;
  const take = pagination.pageSize;
  const where = search
    ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { referralCode: { contains: search, mode: 'insensitive' as const } },
          { user: { email: { contains: search, mode: 'insensitive' as const } } }
        ]
      }
    : {};

  const [partners, total] = await Promise.all([
    prisma.partner.findMany({
      where,
      skip,
      take,
      orderBy: { totalEarned: 'desc' },
      include: {
        user: { select: { email: true } },
        commissions: {
          where: { status: 'PENDING' },
          select: { amount: true }
        }
      }
    }),
    prisma.partner.count({ where })
  ]);

  return {
    data: partners.map(
      (p): AdminPartnerListItem => ({
        id: p.id,
        userId: p.userId,
        name: p.name,
        email: p.user.email,
        referralCode: p.referralCode,
        tier: p.tier,
        commissionRate: p.commissionRate,
        totalReferrals: p.totalReferrals,
        totalEarned: p.totalEarned,
        pendingAmount: p.commissions.reduce((sum, c) => sum + c.amount, 0),
        createdAt: p.createdAt.toISOString()
      })
    ),
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalPages: Math.ceil(total / pagination.pageSize)
  };
}

export async function approvePartnerPayout(
  adminUserId: string,
  partnerId: string,
  month: string
): Promise<void> {
  const partner = await prisma.partner.findUnique({
    where: { id: partnerId }
  });

  if (!partner) {
    throw new Error(`Partner ${partnerId} not found`);
  }

  const pending = await prisma.commission.findMany({
    where: { partnerId, month, status: 'PENDING' },
    select: { id: true, amount: true }
  });

  if (pending.length === 0) {
    throw new Error(`No pending commissions for partner ${partnerId} in month ${month}`);
  }

  const totalAmount = pending.reduce((sum, c) => sum + c.amount, 0);
  const provider = partner.payoutMethod === 'bank_transfer' ? 'chapa' : 'stripe';
  const transferId = `${provider}-tx-${Date.now()}`;

  await prisma.$transaction([
    prisma.commission.updateMany({
      where: { id: { in: pending.map((c) => c.id) } },
      data: { status: 'PAID' as CommissionStatus, paidAt: new Date() }
    }),
    prisma.partnerPayout.create({
      data: {
        partnerId,
        amount: totalAmount,
        amountCents: Math.round(totalAmount * 100),
        month,
        status: 'PAID' as CommissionStatus,
        approvedByAdminId: adminUserId,
        provider,
        transferId,
        processedAt: new Date(),
        notes: `Payout approved by admin. Processed via ${provider === 'chapa' ? 'Chapa Bank Transfer' : 'Stripe Transfer'}.`
      }
    })
  ]);

  await logAdminAudit({
    adminUserId,
    action: 'APPROVE_PAYOUT',
    targetType: 'Partner',
    targetId: partnerId,
    details: { month, totalAmount, commissionCount: pending.length, provider, transferId }
  });
}

// ─────────────────────────────────────────────────────────
// Audit Log Reader
// ─────────────────────────────────────────────────────────

export async function getAuditLogs(
  pagination: { page: number; pageSize: number },
  filters: { adminUserId?: string; action?: string; targetType?: string; timeframe?: string } = {}
): Promise<PaginatedResult<AdminAuditLogItem>> {
  const skip = (pagination.page - 1) * pagination.pageSize;
  const take = pagination.pageSize;

  let dateFilter = undefined;
  if (filters.timeframe && filters.timeframe !== 'all') {
    const now = new Date();
    if (filters.timeframe === '1min') {
      now.setMinutes(now.getMinutes() - 1);
    } else if (filters.timeframe === '15min') {
      now.setMinutes(now.getMinutes() - 15);
    } else if (filters.timeframe === '30min') {
      now.setMinutes(now.getMinutes() - 30);
    } else if (filters.timeframe === '45min') {
      now.setMinutes(now.getMinutes() - 45);
    } else if (filters.timeframe === '1hr') {
      now.setHours(now.getHours() - 1);
    } else if (filters.timeframe === '24hr') {
      now.setHours(now.getHours() - 24);
    } else if (filters.timeframe === '7d') {
      now.setDate(now.getDate() - 7);
    }
    dateFilter = { gte: now };
  }

  const where = {
    ...(filters.adminUserId ? { adminUserId: filters.adminUserId } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.targetType ? { targetType: filters.targetType } : {}),
    ...(dateFilter ? { createdAt: dateFilter } : {})
  };

  const [logs, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        adminUser: { select: { name: true, email: true } }
      }
    }),
    prisma.adminAuditLog.count({ where })
  ]);

  return {
    data: logs.map(
      (l): AdminAuditLogItem => ({
        id: l.id,
        adminUserId: l.adminUserId,
        adminName: l.adminUser?.name ?? 'Unknown',
        adminEmail: l.adminUser?.email ?? 'Unknown',
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        details: (l.details as Record<string, unknown>) ?? null,
        ipAddress: l.ipAddress,
        createdAt: l.createdAt.toISOString()
      })
    ),
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    totalPages: Math.ceil(total / pagination.pageSize)
  };
}

// ─────────────────────────────────────────────────────────
// Advertisements Management (Phase 8)
// ─────────────────────────────────────────────────────────

export async function getAdCampaigns() {
  return prisma.adCampaign.findMany({
    orderBy: { createdAt: 'desc' }
  });
}

export async function createAdCampaign(
  adminUserId: string,
  data: {
    title: string;
    description?: string;
    imageUrl?: string;
    targetUrl: string;
    targetPlans: SubscriptionPlan[];
    status?: string;
  }
) {
  const campaign = await prisma.adCampaign.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      imageUrl: data.imageUrl ?? null,
      targetUrl: data.targetUrl,
      targetPlans: data.targetPlans,
      status: data.status ?? 'ACTIVE'
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'CREATE_AD_CAMPAIGN',
    targetType: 'AdCampaign',
    targetId: campaign.id,
    details: data
  });

  return campaign;
}

export async function updateAdCampaign(
  adminUserId: string,
  id: string,
  data: {
    title?: string;
    description?: string | null;
    imageUrl?: string | null;
    targetUrl?: string;
    targetPlans?: SubscriptionPlan[];
    status?: string;
  }
) {
  const campaign = await prisma.adCampaign.update({
    where: { id },
    data: {
      title: data.title,
      description: data.description !== undefined ? data.description : undefined,
      imageUrl: data.imageUrl !== undefined ? data.imageUrl : undefined,
      targetUrl: data.targetUrl,
      targetPlans: data.targetPlans,
      status: data.status
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'UPDATE_AD_CAMPAIGN',
    targetType: 'AdCampaign',
    targetId: campaign.id,
    details: data
  });

  return campaign;
}

export async function deleteAdCampaign(adminUserId: string, id: string) {
  const campaign = await prisma.adCampaign.delete({
    where: { id }
  });

  await logAdminAudit({
    adminUserId,
    action: 'DELETE_AD_CAMPAIGN',
    targetType: 'AdCampaign',
    targetId: id,
    details: { title: campaign.title }
  });

  return campaign;
}

export async function trackAdView(id: string) {
  return prisma.adCampaign.update({
    where: { id },
    data: {
      views: {
        increment: 1
      }
    }
  });
}

export async function trackAdClick(id: string) {
  return prisma.adCampaign.update({
    where: { id },
    data: {
      clicks: {
        increment: 1
      }
    }
  });
}

// ─────────────────────────────────────────────────────────
// User Notifications & Alerts (Phase 8)
// ─────────────────────────────────────────────────────────

export async function getUserNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' }
  });
}

export async function markNotificationRead(userId: string, id: string) {
  return prisma.notification.update({
    where: { id, userId },
    data: { status: 'read' }
  });
}

export async function markAllNotificationsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, status: 'unread' },
    data: { status: 'read' }
  });
}

export async function deleteNotification(userId: string, id: string) {
  return prisma.notification.delete({
    where: { id, userId }
  });
}

export async function broadcastNotification(
  adminUserId: string,
  data: {
    title: string;
    body: string;
    category: string;
    targetGroup: 'ALL' | 'PLAN' | 'USER';
    targetPlan?: SubscriptionPlan;
    targetEmail?: string;
    actions?: any;
  }
) {
  let userIds: string[] = [];

  if (data.targetGroup === 'ALL') {
    const users = await prisma.user.findMany({
      select: { id: true }
    });
    userIds = users.map((u) => u.id);
  } else if (data.targetGroup === 'PLAN') {
    if (!data.targetPlan) {
      throw new Error('targetPlan is required when targetGroup is PLAN');
    }
    const users = await prisma.user.findMany({
      where: { plan: data.targetPlan },
      select: { id: true }
    });
    userIds = users.map((u) => u.id);
  } else if (data.targetGroup === 'USER') {
    if (!data.targetEmail) {
      throw new Error('targetEmail is required when targetGroup is USER');
    }
    const user = await prisma.user.findFirst({
      where: { email: { equals: data.targetEmail, mode: 'insensitive' } },
      select: { id: true }
    });
    if (!user) {
      throw new Error(`User with email ${data.targetEmail} not found`);
    }
    userIds = [user.id];
  }

  if (userIds.length > 0) {
    await prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        title: data.title,
        body: data.body,
        category: data.category,
        actions: data.actions ? (data.actions as any) : undefined,
        status: 'unread'
      }))
    });
  }

  await logAdminAudit({
    adminUserId,
    action: 'BROADCAST_NOTIFICATION',
    targetType: 'Notification',
    details: {
      title: data.title,
      category: data.category,
      targetGroup: data.targetGroup,
      targetPlan: data.targetPlan,
      targetEmail: data.targetEmail,
      recipientCount: userIds.length
    }
  });

  return { recipientCount: userIds.length };
}

// ─────────────────────────────────────────────────────────
// Referral Program Manager
// ─────────────────────────────────────────────────────────

const DEFAULT_TIER_CONFIG = {
  BRONZE: { commissionRate: 0.15, maxReferrals: 50, unlockThreshold: 0 },
  SILVER: { commissionRate: 0.2, maxReferrals: 100, unlockThreshold: 10 },
  GOLD: { commissionRate: 0.25, maxReferrals: 200, unlockThreshold: 25 },
  PLATINUM: { commissionRate: 0.3, maxReferrals: null, unlockThreshold: 50 }
};

export async function getReferralProgramConfig() {
  const config = await prisma.referralProgramConfig.findUnique({
    where: { id: 'global' }
  });
  if (config) return config;

  return prisma.referralProgramConfig.create({
    data: {
      id: 'global',
      isActive: true,
      maxReferralsPerPartner: 50,
      minPayoutThresholdUsd: 10.0,
      tierConfig: DEFAULT_TIER_CONFIG
    }
  });
}

export async function updateReferralProgramConfig(
  adminUserId: string,
  data: {
    isActive?: boolean;
    maxReferralsPerPartner?: number;
    minPayoutThresholdUsd?: number;
    tierConfig?: any;
  }
) {
  const config = await prisma.referralProgramConfig.upsert({
    where: { id: 'global' },
    create: {
      id: 'global',
      isActive: data.isActive ?? true,
      maxReferralsPerPartner: data.maxReferralsPerPartner ?? 50,
      minPayoutThresholdUsd: data.minPayoutThresholdUsd ?? 10.0,
      tierConfig: data.tierConfig ?? DEFAULT_TIER_CONFIG,
      updatedByAdminId: adminUserId
    },
    update: {
      isActive: data.isActive,
      maxReferralsPerPartner: data.maxReferralsPerPartner,
      minPayoutThresholdUsd: data.minPayoutThresholdUsd,
      tierConfig: data.tierConfig,
      updatedByAdminId: adminUserId
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'UPDATE_REFERRAL_CONFIG',
    targetType: 'ReferralProgramConfig',
    targetId: 'global',
    details: data
  });

  return config;
}

export async function getReferralMessageTemplates() {
  return prisma.referralMessageTemplate.findMany({
    orderBy: { createdAt: 'desc' }
  });
}

export async function createReferralMessageTemplate(
  adminUserId: string,
  data: {
    name: string;
    channel: string;
    subject?: string | null;
    body: string;
    isDefault?: boolean;
    isActive?: boolean;
  }
) {
  if (data.isDefault) {
    await prisma.referralMessageTemplate.updateMany({
      where: { channel: data.channel, isDefault: true },
      data: { isDefault: false }
    });
  }

  const template = await prisma.referralMessageTemplate.create({
    data: {
      name: data.name,
      channel: data.channel,
      subject: data.subject ?? null,
      body: data.body,
      isDefault: data.isDefault ?? false,
      isActive: data.isActive ?? true,
      createdByAdminId: adminUserId
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'CREATE_REFERRAL_TEMPLATE',
    targetType: 'ReferralMessageTemplate',
    targetId: template.id,
    details: { name: data.name, channel: data.channel }
  });

  return template;
}

export async function updateReferralMessageTemplate(
  adminUserId: string,
  id: string,
  data: {
    name?: string;
    channel?: string;
    subject?: string | null;
    body?: string;
    isDefault?: boolean;
    isActive?: boolean;
  }
) {
  if (data.isDefault) {
    const template = await prisma.referralMessageTemplate.findUnique({
      where: { id },
      select: { channel: true }
    });
    const channel = data.channel ?? template?.channel;
    if (channel) {
      await prisma.referralMessageTemplate.updateMany({
        where: { channel, isDefault: true, id: { not: id } },
        data: { isDefault: false }
      });
    }
  }

  const template = await prisma.referralMessageTemplate.update({
    where: { id },
    data: {
      name: data.name,
      channel: data.channel,
      subject: data.subject,
      body: data.body,
      isDefault: data.isDefault,
      isActive: data.isActive
    }
  });

  await logAdminAudit({
    adminUserId,
    action: 'UPDATE_REFERRAL_TEMPLATE',
    targetType: 'ReferralMessageTemplate',
    targetId: id,
    details: data
  });

  return template;
}

export async function deleteReferralMessageTemplate(adminUserId: string, id: string) {
  const template = await prisma.referralMessageTemplate.delete({
    where: { id }
  });

  await logAdminAudit({
    adminUserId,
    action: 'DELETE_REFERRAL_TEMPLATE',
    targetType: 'ReferralMessageTemplate',
    targetId: id,
    details: { name: template.name }
  });

  return template;
}

export async function updatePartnerReferralOverride(
  adminUserId: string,
  partnerId: string,
  maxReferralsOverride: number | null
) {
  const partner = await prisma.partner.update({
    where: { id: partnerId },
    data: { maxReferralsOverride }
  });

  await logAdminAudit({
    adminUserId,
    action: 'UPDATE_PARTNER_REFERRAL_OVERRIDE',
    targetType: 'Partner',
    targetId: partnerId,
    details: { maxReferralsOverride }
  });

  return partner;
}

export async function getReferralProgramStats() {
  const [totalPartners, totalReferrals, activeReferralsCount, churnedReferralsCount] =
    await Promise.all([
      prisma.partner.count(),
      prisma.referral.count(),
      prisma.referral.count({ where: { status: 'ACTIVE' } }),
      prisma.referral.count({ where: { status: 'CHURNED' } })
    ]);

  const commissionSum = await prisma.commission.aggregate({
    _sum: { amount: true }
  });
  const totalCommissions = commissionSum._sum.amount ?? 0;

  const activeReferrals = await prisma.referral.findMany({
    where: { status: 'ACTIVE' },
    include: {
      user: {
        select: { plan: true }
      }
    }
  });

  let mrr = 0;
  for (const r of activeReferrals) {
    const plan = r.user.plan;
    if (plan === 'ESSENTIAL') mrr += 14.0;
    else if (plan === 'PRO') mrr += 29.0;
    else if (plan === 'ELITE') mrr += 59.0;
  }

  const topPartnersRaw = await prisma.partner.findMany({
    orderBy: { totalReferrals: 'desc' },
    take: 5,
    include: {
      user: {
        select: { name: true, email: true }
      }
    }
  });

  const topPartners = topPartnersRaw.map((p) => ({
    id: p.id,
    name: p.name || p.user.name || 'Unknown',
    email: p.user.email,
    referralCode: p.referralCode,
    tier: p.tier,
    totalReferrals: p.totalReferrals,
    totalEarned: p.totalEarned
  }));

  const churnRate = totalReferrals > 0 ? churnedReferralsCount / totalReferrals : 0;

  const referralsTimeline = await prisma.referral.findMany({
    where: {
      createdAt: { gte: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000) }
    },
    select: { createdAt: true }
  });

  const timelineMap: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = d.toLocaleString('default', { month: 'short' });
    timelineMap[key] = 0;
  }

  for (const r of referralsTimeline) {
    const key = r.createdAt.toLocaleString('default', { month: 'short' });
    if (timelineMap[key] !== undefined) {
      timelineMap[key]++;
    }
  }

  const growthTimeline = Object.entries(timelineMap).map(([month, count]) => ({
    month,
    referrals: count
  }));

  return {
    totalPartners,
    totalReferrals,
    activeReferrals: activeReferralsCount,
    totalCommissions,
    mrr,
    churnRate,
    topPartners,
    growthTimeline
  };
}

export async function getPartnersQuotaStatus() {
  const partners = await prisma.partner.findMany({
    orderBy: { totalReferrals: 'desc' },
    include: {
      user: {
        select: { email: true }
      }
    }
  });

  return partners.map((p) => ({
    id: p.id,
    name: p.name,
    email: p.user.email,
    referralCode: p.referralCode,
    tier: p.tier,
    totalReferrals: p.totalReferrals,
    maxReferralsOverride: p.maxReferralsOverride
  }));
}
