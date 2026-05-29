import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import {
  getReferralProgramConfig,
  getReferralProgramStats,
  getReferralMessageTemplates,
  getPartnersQuotaStatus
} from '@/features/admin/api/service';
import ReferralManagerClient from '@/features/admin/components/admin-referral-manager';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Referral Program Manager — Admin — FitLife AI',
  description: 'Manage referral program configurations, overrides, and templates.'
};

export default async function ReferralManagerPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    redirect('/dashboard/overview');
  }

  const [config, stats, templates, partners] = await Promise.all([
    getReferralProgramConfig(),
    getReferralProgramStats(),
    getReferralMessageTemplates(),
    getPartnersQuotaStatus()
  ]);

  // Serialize models for client component consumption
  const serializedConfig = {
    id: config.id,
    isActive: config.isActive,
    maxReferralsPerPartner: config.maxReferralsPerPartner,
    minPayoutThresholdUsd: config.minPayoutThresholdUsd,
    tierConfig: config.tierConfig as any,
    updatedAt: config.updatedAt.toISOString(),
    updatedByAdminId: config.updatedByAdminId
  };

  const serializedTemplates = templates.map((t) => ({
    id: t.id,
    name: t.name,
    channel: t.channel as 'general' | 'email' | 'sms' | 'whatsapp',
    subject: t.subject,
    body: t.body,
    isDefault: t.isDefault,
    isActive: t.isActive,
    usageCount: t.usageCount,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    createdByAdminId: t.createdByAdminId
  }));

  const serializedStats = {
    totalPartners: stats.totalPartners,
    totalReferrals: stats.totalReferrals,
    activeReferrals: stats.activeReferrals,
    totalCommissions: stats.totalCommissions,
    mrr: stats.mrr,
    churnRate: stats.churnRate,
    topPartners: stats.topPartners,
    growthTimeline: stats.growthTimeline
  };

  return (
    <PageContainer>
      <ReferralManagerClient
        initialConfig={serializedConfig}
        initialStats={serializedStats}
        initialTemplates={serializedTemplates}
        initialPartners={partners}
      />
    </PageContainer>
  );
}
