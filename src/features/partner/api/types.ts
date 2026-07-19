export interface EarningsTimelinePoint {
  month: string;
  amount: number;
}

export interface ReferralListItem {
  id: string;
  userName: string;
  userEmail: string;
  userPlan: string;
  userJoinedAt: string;
  status: 'PENDING' | 'ACTIVE' | 'CHURNED';
  totalCommission: number;
  paidCommission: number;
  createdAt: string;
  ltv: number;
  engagementScore: number;
  shareProgressConsent: boolean;
}

export interface CommissionListItem {
  id: string;
  amount: number;
  month: string;
  status: 'PENDING' | 'RESERVED' | 'PAID';
  paidAt: string | null;
  clientAmount: number | null;
  referralName: string;
}

export interface PartnerDashboardMetrics {
  totalReferrals: number;
  activeClients: number;
  totalEarned: number;
  pendingPayout: number;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  commissionRate: number;
  referralCode: string;
  nextTierReferralsNeeded: number;
  referrals: ReferralListItem[];
  commissions: CommissionListItem[];
  earningsTimeline: EarningsTimelinePoint[];
}

export interface WorkoutActivityItem {
  id: string;
  sessionType: string;
  durationMin: number;
  completedAt: string;
  status: string;
}

export interface ProgressLogItem {
  id: string;
  loggedAt: string;
  weightKg: number | null;
  energyLevel: number | null;
  steps: number | null;
}

export interface ReferralDeepDive {
  id: string;
  userName: string;
  userEmail: string;
  userPlan: string;
  userJoinedAt: string;
  status: 'PENDING' | 'ACTIVE' | 'CHURNED';
  ltv: number;
  engagementScore: number;
  shareProgressConsent: boolean;
  workoutsLogged30Days: number;
  progressLogs30Days: number;
  lastActiveAt: string | null;
  churnedAt: string | null;
  earningsTimeline: EarningsTimelinePoint[];
  anonymizedWorkoutStreak: number;
  anonymizedWeightDelta: number | null;
  workouts: WorkoutActivityItem[];
  logs: ProgressLogItem[];
}
