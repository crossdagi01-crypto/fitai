/**
 * FitLife AI — Admin Service Types
 *
 * Type definitions for the super-admin backend layer.
 * All paginated list endpoints and deep-view endpoints use these types.
 */

import type {
  AiProvider,
  AiTaskType,
  CommissionStatus,
  PartnerTier,
  PlanStatus,
  SubscriptionPlan,
  UserRole
} from '@prisma/client';

// ─────────────────────────────────────────────────────────
// Pagination
// ─────────────────────────────────────────────────────────

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ─────────────────────────────────────────────────────────
// Client / User Types
// ─────────────────────────────────────────────────────────

export interface AdminClientListItem {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
  plan: SubscriptionPlan;
  goal: string | null;
  onboardingComplete: boolean;
  currentStreak: number;
  totalWorkouts: number;
  createdAt: string;
  lastWorkoutAt: string | null;
  hasReferral: boolean;
  mealPlanCount: number;
}

export interface AdminClientFilters {
  search?: string;
  plan?: SubscriptionPlan;
  goal?: string;
  onboardingComplete?: boolean;
  hasStreak?: boolean;
}

export interface AdminUserDeepView {
  // Core identity
  id: string;
  name: string | null;
  email: string;
  emailVerified: string | null;
  image: string | null;
  role: UserRole;
  plan: SubscriptionPlan;
  createdAt: string;
  updatedAt: string;

  // Password metadata (never the actual hash)
  hasPassword: boolean;
  passwordAlgorithm: string | null;

  // Profile
  profile: {
    age: number | null;
    sex: string | null;
    heightCm: number | null;
    weightKg: number | null;
    targetWeightKg: number | null;
    bodyFatPct: number | null;
    goal: string | null;
    activityLevel: string | null;
    tdee: number | null;
    experience: string | null;
    injuries: string | null;
    trainingDaysPerWeek: number | null;
    workoutLocation: string | null;
    equipment: string[];
    currentStreak: number;
    longestStreak: number;
    totalWorkouts: number;
    lastWorkoutAt: string | null;
    onboardingComplete: boolean;
  } | null;

  // Linked OAuth accounts
  linkedAccounts: Array<{
    provider: string;
    providerAccountId: string;
    scope: string | null;
    createdAt?: string;
  }>;

  // Recent progress logs (last 30)
  progressLogs: Array<{
    id: string;
    loggedAt: string;
    weightKg: number | null;
    bodyFatPct: number | null;
    energyLevel: number | null;
    sleepHours: number | null;
    steps: number | null;
    moodScore: number | null;
  }>;

  // Meal plan history (last 10)
  mealPlans: Array<{
    id: string;
    weekNumber: number;
    status: PlanStatus;
    totalKcal: number | null;
    aiModel: string | null;
    createdAt: string;
  }>;

  // Training programs (last 5)
  trainingPrograms: Array<{
    id: string;
    name: string;
    goal: string;
    status: string;
    aiModel: string | null;
    createdAt: string;
  }>;

  // AI usage summary for this user
  aiUsageSummary: {
    totalCost: number;
    totalTokens: number;
    totalCalls: number;
    byProvider: Record<string, { cost: number; calls: number }>;
  };

  // Referral info
  referral: {
    partnerId: string;
    partnerName: string;
    status: string;
    createdAt: string;
  } | null;

  // AI preference
  aiPreference: {
    primaryProvider: AiProvider | null;
    fallbackChain: AiProvider[];
    notes: string | null;
  } | null;
}

// ─────────────────────────────────────────────────────────
// AI Usage / Cost Analytics
// ─────────────────────────────────────────────────────────

export interface AiUsageFilters {
  provider?: AiProvider;
  taskType?: AiTaskType;
  userId?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface AiUsageSummary {
  totalCost: number;
  totalTokens: number;
  totalCalls: number;
  successRate: number;
  byProvider: Record<string, { cost: number; calls: number; tokens: number; successRate: number }>;
  byTaskType: Record<string, { cost: number; calls: number }>;
  topUsersByCost: Array<{ userId: string; userName: string; cost: number; calls: number }>;
}

export interface AiUsageTimeSeries {
  date: string; // YYYY-MM-DD
  cost: number;
  calls: number;
  tokens: number;
  byProvider: Record<string, number>; // provider → cost
}

// ─────────────────────────────────────────────────────────
// Partner Financials
// ─────────────────────────────────────────────────────────

export interface AdminPartnerListItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  referralCode: string;
  tier: PartnerTier;
  commissionRate: number;
  totalReferrals: number;
  totalEarned: number;
  pendingAmount: number;
  createdAt: string;
}

export interface AdminPartnerDetail extends AdminPartnerListItem {
  referrals: Array<{
    id: string;
    userId: string;
    userName: string;
    userEmail: string;
    status: string;
    plan: string;
    createdAt: string;
    lifetimeValue: number;
  }>;
  commissions: Array<{
    id: string;
    amount: number;
    month: string;
    status: CommissionStatus;
    createdAt: string;
    referralUserName: string;
  }>;
  monthlyEarnings: Array<{ month: string; earned: number; pending: number }>;
}

// ─────────────────────────────────────────────────────────
// Audit Log
// ─────────────────────────────────────────────────────────

export interface AdminAuditLogItem {
  id: string;
  adminUserId: string;
  adminName: string;
  adminEmail: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

// ─────────────────────────────────────────────────────────
// AI Provider Config
// ─────────────────────────────────────────────────────────

export interface AdminAiProviderConfig {
  id: string;
  provider: AiProvider;
  maskedApiKey: string | null; // never the real key
  modelName: string;
  isActive: boolean;
  priority: number;
  costPer1kInputTokens: number;
  costPer1kOutputTokens: number;
  createdAt: string;
  updatedAt: string;
}

// Known admin actions for the audit log
export const ADMIN_ACTIONS = {
  VIEW_CREDENTIALS: 'VIEW_CREDENTIALS',
  CHANGE_AI_PROVIDER: 'CHANGE_AI_PROVIDER',
  SET_USER_AI_PREF: 'SET_USER_AI_PREF',
  IMPERSONATE_USER: 'IMPERSONATE_USER',
  REVOKE_IMPERSONATION: 'REVOKE_IMPERSONATION',
  FORCE_RESET_PASSWORD: 'FORCE_RESET_PASSWORD',
  APPROVE_PAYOUT: 'APPROVE_PAYOUT',
  BULK_REGEN_PLANS: 'BULK_REGEN_PLANS',
  CHANGE_PLAN_STATUS: 'CHANGE_PLAN_STATUS',
  MANUAL_PLAN_OVERRIDE: 'MANUAL_PLAN_OVERRIDE',
  UPDATE_PARTNER_TIER: 'UPDATE_PARTNER_TIER',
  CHANGE_USER_PLAN: 'CHANGE_USER_PLAN',
  EXPORT_USER_DATA: 'EXPORT_USER_DATA',
  CREATE_AD_CAMPAIGN: 'CREATE_AD_CAMPAIGN',
  UPDATE_AD_CAMPAIGN: 'UPDATE_AD_CAMPAIGN',
  DELETE_AD_CAMPAIGN: 'DELETE_AD_CAMPAIGN',
  BROADCAST_NOTIFICATION: 'BROADCAST_NOTIFICATION',
  UPDATE_REFERRAL_CONFIG: 'UPDATE_REFERRAL_CONFIG',
  CREATE_REFERRAL_TEMPLATE: 'CREATE_REFERRAL_TEMPLATE',
  UPDATE_REFERRAL_TEMPLATE: 'UPDATE_REFERRAL_TEMPLATE',
  DELETE_REFERRAL_TEMPLATE: 'DELETE_REFERRAL_TEMPLATE',
  UPDATE_PARTNER_REFERRAL_OVERRIDE: 'UPDATE_PARTNER_REFERRAL_OVERRIDE'
} as const;

export type AdminAction = (typeof ADMIN_ACTIONS)[keyof typeof ADMIN_ACTIONS];
