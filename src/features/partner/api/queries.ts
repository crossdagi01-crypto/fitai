import { queryOptions } from '@tanstack/react-query';
import type { PartnerDashboardMetrics, ReferralDeepDive } from './types';

export const partnerKeys = {
  all: ['partner'] as const,
  dashboard: () => [...partnerKeys.all, 'dashboard'] as const,
  referralDetail: (id: string) => [...partnerKeys.all, 'referral', id] as const
};

export const partnerDashboardQueryOptions = (partnerUserId?: string) =>
  queryOptions({
    queryKey: partnerKeys.dashboard(),
    queryFn: async (): Promise<PartnerDashboardMetrics> => {
      if (typeof window === 'undefined') {
        if (!partnerUserId) {
          throw new Error('partnerUserId is required for server-side prefetching');
        }
        const { getPartnerDashboard } = await import('./service');
        return getPartnerDashboard(partnerUserId);
      }
      const res = await fetch('/api/partner/dashboard');
      if (!res.ok) {
        throw new Error('Failed to fetch partner dashboard');
      }
      return res.json();
    }
  });

export const partnerReferralDetailQueryOptions = (id: string, partnerUserId?: string) =>
  queryOptions({
    queryKey: partnerKeys.referralDetail(id),
    queryFn: async (): Promise<ReferralDeepDive> => {
      if (typeof window === 'undefined') {
        if (!partnerUserId) {
          throw new Error('partnerUserId is required for server-side prefetching');
        }
        const { getReferralDeepDive } = await import('./service');
        return getReferralDeepDive(id, partnerUserId);
      }
      const res = await fetch(`/api/partner/referrals/${id}`);
      if (!res.ok) {
        throw new Error('Failed to fetch referral details');
      }
      return res.json();
    }
  });
