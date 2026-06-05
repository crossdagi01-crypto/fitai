'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

interface TierConfig {
  commissionRate: number;
  maxReferrals: number | null;
  unlockThreshold: number;
}

interface ProgramConfig {
  id: string;
  isActive: boolean;
  maxReferralsPerPartner: number;
  minPayoutThresholdUsd: number;
  tierConfig: Record<'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM', TierConfig>;
  updatedAt: string;
  updatedByAdminId: string | null;
}

interface MessageTemplate {
  id: string;
  name: string;
  channel: 'general' | 'email' | 'sms' | 'whatsapp';
  subject: string | null;
  body: string;
  isDefault: boolean;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PartnerQuotaStatus {
  id: string;
  name: string;
  email: string;
  referralCode: string;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  totalReferrals: number;
  maxReferralsOverride: number | null;
}

interface ReferralStats {
  totalPartners: number;
  totalReferrals: number;
  activeReferrals: number;
  totalCommissions: number;
  mrr: number;
  churnRate: number;
  topPartners: Array<{
    id: string;
    name: string;
    email: string;
    referralCode: string;
    tier: string;
    totalReferrals: number;
    totalEarned: number;
  }>;
  growthTimeline: Array<{ month: string; referrals: number }>;
}

interface ReferralManagerClientProps {
  initialConfig: ProgramConfig;
  initialStats: ReferralStats;
  initialTemplates: MessageTemplate[];
  initialPartners: PartnerQuotaStatus[];
}

const TIER_THEMES: Record<string, { badge: string; color: string; border: string }> = {
  BRONZE: {
    badge: 'bg-amber-600/10 text-amber-500 border-amber-600/30',
    color: 'text-amber-500',
    border: 'border-amber-600/20'
  },
  SILVER: {
    badge: 'bg-slate-400/10 text-slate-400 border-slate-400/30',
    color: 'text-slate-400',
    border: 'border-slate-400/20'
  },
  GOLD: {
    badge: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30',
    color: 'text-yellow-500',
    border: 'border-yellow-500/20'
  },
  PLATINUM: {
    badge: 'bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF]/30',
    color: 'text-[#00E5FF]',
    border: 'border-[#00E5FF]/20'
  }
};

const CHANNEL_THEMES: Record<
  string,
  { label: string; Icon: React.ComponentType<any>; badge: string }
> = {
  general: {
    label: 'General Link',
    Icon: Icons.externalLink,
    badge: 'bg-slate-500/10 text-slate-400 border-slate-500/20'
  },
  email: {
    label: 'Email',
    Icon: CustomIcons.Mail,
    badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
  },
  sms: {
    label: 'SMS',
    Icon: CustomIcons.Chat,
    badge: 'bg-green-500/10 text-green-400 border-green-500/20'
  },
  whatsapp: {
    label: 'WhatsApp',
    Icon: CustomIcons.Status.Active,
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  }
};

export default function ReferralManagerClient({
  initialConfig,
  initialStats,
  initialTemplates,
  initialPartners
}: ReferralManagerClientProps) {
  // Page States
  const [config, setConfig] = useState<ProgramConfig>(initialConfig);
  const [stats, setStats] = useState<ReferralStats>(initialStats);
  const [templates, setTemplates] = useState<MessageTemplate[]>(initialTemplates);
  const [partners, setPartners] = useState<PartnerQuotaStatus[]>(initialPartners);

  // Search filter for partner quota overrides
  const [partnerSearch, setPartnerSearch] = useState('');

  // Dialog state for Message Template CRUD
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState<Partial<MessageTemplate>>({
    name: '',
    channel: 'general',
    subject: '',
    body: '',
    isDefault: false,
    isActive: true
  });
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  // Saving states
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [savingPartnerId, setSavingPartnerId] = useState<string | null>(null);

  // Quota Override input tracking
  const [overrideInputs, setOverrideInputs] = useState<Record<string, string>>({});

  // 1. Config Handlers
  const handleConfigChange = (field: keyof ProgramConfig, value: any) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const handleTierConfigChange = (
    tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM',
    field: keyof TierConfig,
    value: any
  ) => {
    setConfig((prev) => ({
      ...prev,
      tierConfig: {
        ...prev.tierConfig,
        [tier]: {
          ...prev.tierConfig[tier],
          [field]: value
        }
      }
    }));
  };

  const handleSaveConfig = async () => {
    // Validate tier thresholds are ascending
    const bronzeThreshold = config.tierConfig.BRONZE.unlockThreshold;
    const silverThreshold = config.tierConfig.SILVER.unlockThreshold;
    const goldThreshold = config.tierConfig.GOLD.unlockThreshold;
    const platinumThreshold = config.tierConfig.PLATINUM.unlockThreshold;

    if (
      silverThreshold <= bronzeThreshold ||
      goldThreshold <= silverThreshold ||
      platinumThreshold <= goldThreshold
    ) {
      toast.error(
        'Tier Unlock thresholds must be in strictly ascending order: BRONZE < SILVER < GOLD < PLATINUM'
      );
      return;
    }

    setIsSavingConfig(true);
    try {
      const response = await fetch('/api/admin/referral-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      if (!response.ok) throw new Error('Failed to update config');
      const updatedConfig = await response.json();
      setConfig(updatedConfig);
      toast.success('Referral settings updated successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save configuration settings');
    } finally {
      setIsSavingConfig(false);
    }
  };

  // 2. Template CRUD Handlers
  const handleOpenCreateTemplate = () => {
    setEditingTemplateId(null);
    setTemplateForm({
      name: '',
      channel: 'general',
      subject: '',
      body: '',
      isDefault: false,
      isActive: true
    });
    setIsTemplateDialogOpen(true);
  };

  const handleOpenEditTemplate = (tmpl: MessageTemplate) => {
    setEditingTemplateId(tmpl.id);
    setTemplateForm({
      name: tmpl.name,
      channel: tmpl.channel,
      subject: tmpl.subject || '',
      body: tmpl.body,
      isDefault: tmpl.isDefault,
      isActive: tmpl.isActive
    });
    setIsTemplateDialogOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!templateForm.name?.trim()) {
      toast.error('Template name is required');
      return;
    }
    if (!templateForm.body?.trim()) {
      toast.error('Template body content is required');
      return;
    }

    setIsSavingTemplate(true);
    try {
      const url = editingTemplateId
        ? `/api/admin/referral-templates/${editingTemplateId}`
        : '/api/admin/referral-templates';
      const method = editingTemplateId ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(templateForm)
      });

      if (!response.ok) throw new Error('Failed to save template');
      const saved = await response.json();

      if (editingTemplateId) {
        setTemplates((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        toast.success('Template updated successfully');
      } else {
        setTemplates((prev) => [saved, ...prev]);
        toast.success('Template created successfully');
      }
      setIsTemplateDialogOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save message template');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      const response = await fetch(`/api/admin/referral-templates/${id}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete template');
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      toast.success('Template deleted successfully');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete message template');
    }
  };

  // Render mock template preview replacement
  const renderPreviewText = (body: string, code: string = 'FITLIFE50') => {
    const base =
      typeof window !== 'undefined' ? window.location.origin : 'https://fitness.gnexuset.com';
    return body
      .replace(/{referralCode}/g, code)
      .replace(/{partnerName}/g, 'Alex Carter')
      .replace(/{appUrl}/g, `${base}/invite`)
      .replace(/{planName}/g, 'Pro Plan');
  };

  const handleCopyPreview = (body: string) => {
    const text = renderPreviewText(body);
    navigator.clipboard.writeText(text);
    toast.success('Rendered invite preview copied to clipboard!');
  };

  // 3. Partner Quota Override Handlers
  const handleQuotaInputChange = (partnerId: string, value: string) => {
    setOverrideInputs((prev) => ({ ...prev, [partnerId]: value }));
  };

  const handleSaveQuotaOverride = async (partnerId: string) => {
    const inputValue = overrideInputs[partnerId];
    if (inputValue === undefined) return;

    const parsedVal = inputValue.trim() === '' ? null : parseInt(inputValue.trim(), 10);
    if (parsedVal !== null && (isNaN(parsedVal) || parsedVal < 0)) {
      toast.error('Override limit must be a positive integer or empty (to remove override)');
      return;
    }

    setSavingPartnerId(partnerId);
    try {
      const response = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_quota_override',
          partnerId,
          maxReferralsOverride: parsedVal
        })
      });

      if (!response.ok) throw new Error('Failed to save override');
      const data = await response.json();

      setPartners((prev) =>
        prev.map((p) => (p.id === partnerId ? { ...p, maxReferralsOverride: parsedVal } : p))
      );
      toast.success(`Referral limit override saved for ${data.partner.name || 'partner'}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save referral limit override');
    } finally {
      setSavingPartnerId(null);
    }
  };

  // Filter partners
  const filteredPartners = partners.filter(
    (p) =>
      p.name.toLowerCase().includes(partnerSearch.toLowerCase()) ||
      p.email.toLowerCase().includes(partnerSearch.toLowerCase()) ||
      p.referralCode.toLowerCase().includes(partnerSearch.toLowerCase())
  );

  return (
    <div className='space-y-8 pb-12'>
      {/* Page Header */}
      <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
        <div>
          <h1 className='text-3xl font-extrabold tracking-tight bg-gradient-to-r from-teal-400 via-cyan-400 to-[#00E5FF] bg-clip-text text-transparent'>
            Referral Program Manager
          </h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Control rules, payouts, tiers, templates, and quota overrides for your partner network.
          </p>
        </div>
        <div className='flex items-center gap-3 bg-card/40 backdrop-blur-md border border-border/60 px-4 py-2.5 rounded-full shadow-inner'>
          <span className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
            Program Status:
          </span>
          <div className='flex items-center gap-2'>
            <div
              className={`h-2.5 w-2.5 rounded-full ${config.isActive ? 'bg-[#00E5FF] animate-pulse shadow-[0_0_8px_#00E5FF]' : 'bg-red-500'}`}
            />
            <span
              className={`text-sm font-bold ${config.isActive ? 'text-cyan-400' : 'text-red-500'}`}
            >
              {config.isActive ? 'ACTIVE' : 'PAUSED'}
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 1 — Live Stats Bar */}
      <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4'>
        {[
          {
            label: 'Active Partners',
            value: stats.totalPartners,
            iconKey: 'People',
            color: 'from-[#4F8EF7]/10 to-[#7B5EA7]/5'
          },
          {
            label: 'Total Referrals',
            value: stats.totalReferrals,
            iconKey: 'Growth',
            color: 'from-[#00E5FF]/10 to-transparent'
          },
          {
            label: 'Active Referrals',
            value: stats.activeReferrals,
            iconKey: 'Lightning',
            color: 'from-emerald-500/10 to-transparent'
          },
          {
            label: 'Commissions Paid',
            value: `$${stats.totalCommissions.toLocaleString()}`,
            iconKey: 'Finance',
            color: 'from-yellow-500/10 to-transparent'
          },
          {
            label: 'MRR from Referrals',
            value: `$${stats.mrr.toLocaleString()}`,
            iconKey: 'Bank',
            color: 'from-purple-500/10 to-transparent'
          },
          {
            label: 'Active Rate',
            value: `${stats.totalReferrals > 0 ? ((stats.activeReferrals / stats.totalReferrals) * 100).toFixed(1) : '0'}%`,
            iconKey: 'Target',
            color: 'from-teal-500/10 to-transparent'
          }
        ].map((stat, i) => {
          const StatIcon = (CustomIcons[stat.iconKey as keyof typeof CustomIcons] ||
            CustomIcons.Target) as any;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              className={`relative overflow-hidden bg-card/30 backdrop-blur-md border border-border/80 rounded-2xl p-4 shadow-lg hover:shadow-primary/5 hover:border-border transition-all group`}
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${stat.color} pointer-events-none`}
              />
              <div className='mb-2 text-primary'>
                <StatIcon size={24} />
              </div>
              <div className='text-2xl font-bold tracking-tight'>{stat.value}</div>
              <div className='text-xs text-muted-foreground mt-1 font-medium group-hover:text-foreground transition-colors'>
                {stat.label}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Referral growth line chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className='bg-card/20 backdrop-blur-md border border-border/80 rounded-2xl p-6 shadow-xl relative'
      >
        <h3 className='text-base font-semibold mb-4 flex items-center gap-2'>
          <CustomIcons.Growth size={16} />
          <span>Monthly Referral Growth</span>
          <span className='text-xs font-normal text-muted-foreground'>(past 6 months)</span>
        </h3>
        <div className='h-[200px] w-full'>
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={stats.growthTimeline}
              margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id='colorReferrals' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='5%' stopColor='#00E5FF' stopOpacity={0.25} />
                  <stop offset='95%' stopColor='#00E5FF' stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray='3 3' stroke='#2A2A40' vertical={false} />
              <XAxis dataKey='month' stroke='#666' fontSize={11} tickLine={false} />
              <YAxis stroke='#666' fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111118',
                  borderColor: '#2A2A40',
                  borderRadius: '12px'
                }}
                labelStyle={{ fontSize: '11px', color: '#888' }}
              />
              <Area
                type='monotone'
                dataKey='referrals'
                stroke='#00E5FF'
                strokeWidth={2.5}
                fillOpacity={1}
                fill='url(#colorReferrals)'
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Main Grid: Control Panel (Left) & Templates (Right) */}
      <div className='grid gap-6 lg:grid-cols-5'>
        {/* SECTION 2 — Program Control Panel */}
        <div className='lg:col-span-2 space-y-6'>
          <Card className='bg-card/20 backdrop-blur-md border-border/80 shadow-xl overflow-hidden'>
            <CardHeader className='border-b border-border/40 pb-4'>
              <CardTitle className='text-lg font-bold flex items-center gap-2'>
                <Icons.settings size={16} />
                <span>Program Controls</span>
              </CardTitle>
            </CardHeader>
            <CardContent className='p-6 space-y-6'>
              {/* Active Switch */}
              <div className='flex items-center justify-between p-4 bg-muted/40 rounded-2xl border border-border/40 hover:border-primary/20 transition-all'>
                <div className='space-y-1'>
                  <Label htmlFor='isActive' className='font-bold cursor-pointer'>
                    Referral Program
                  </Label>
                  <p className='text-xs text-muted-foreground'>
                    Toggle the whole program on or off globally.
                  </p>
                </div>
                <Switch
                  id='isActive'
                  checked={config.isActive}
                  onCheckedChange={(checked) => handleConfigChange('isActive', checked)}
                />
              </div>

              {/* Settings Inputs */}
              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='maxReferrals' className='font-semibold'>
                    Default Max Limit
                  </Label>
                  <Input
                    id='maxReferrals'
                    type='number'
                    min={0}
                    value={config.maxReferralsPerPartner}
                    onChange={(e) =>
                      handleConfigChange(
                        'maxReferralsPerPartner',
                        parseInt(e.target.value, 10) || 0
                      )
                    }
                    className='bg-background/40'
                  />
                  <p className='text-[10px] text-muted-foreground'>Default cap per partner</p>
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='minPayout' className='font-semibold'>
                    Min Payout (USD)
                  </Label>
                  <Input
                    id='minPayout'
                    type='number'
                    min={0}
                    step={1}
                    value={config.minPayoutThresholdUsd}
                    onChange={(e) =>
                      handleConfigChange('minPayoutThresholdUsd', parseFloat(e.target.value) || 0)
                    }
                    className='bg-background/40'
                  />
                  <p className='text-[10px] text-muted-foreground'>Minimum to release payout</p>
                </div>
              </div>

              {/* Editable Tier Table */}
              <div className='space-y-3 pt-2'>
                <h4 className='text-sm font-bold text-muted-foreground uppercase tracking-wider'>
                  Tier Thresholds & Rates
                </h4>
                <div className='border border-border/50 rounded-2xl overflow-hidden bg-background/25'>
                  <Table>
                    <TableHeader className='bg-muted/30'>
                      <TableRow className='border-b border-border/50'>
                        <TableHead className='font-bold text-xs py-2'>Tier</TableHead>
                        <TableHead className='font-bold text-xs py-2'>Comm %</TableHead>
                        <TableHead className='font-bold text-xs py-2'>Cap</TableHead>
                        <TableHead className='font-bold text-xs py-2'>Unlock at</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const).map((tier) => {
                        const tc = config.tierConfig[tier];
                        if (!tc) return null;
                        const theme = TIER_THEMES[tier];
                        return (
                          <TableRow
                            key={tier}
                            className='border-b border-border/30 hover:bg-muted/10 transition-colors'
                          >
                            <TableCell className='py-2.5 font-bold text-sm'>
                              <span className={theme.color}>{tier}</span>
                            </TableCell>
                            <TableCell className='py-2.5'>
                              <div className='flex items-center gap-1'>
                                <Input
                                  type='number'
                                  min={0}
                                  max={100}
                                  value={Math.round(tc.commissionRate * 100)}
                                  onChange={(e) =>
                                    handleTierConfigChange(
                                      tier,
                                      'commissionRate',
                                      (parseInt(e.target.value, 10) || 0) / 100
                                    )
                                  }
                                  className='w-16 h-8 text-xs text-center px-1'
                                />
                                <span className='text-xs font-semibold text-muted-foreground'>
                                  %
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className='py-2.5'>
                              {tier === 'PLATINUM' ? (
                                <span className='text-xs font-semibold text-muted-foreground px-2'>
                                  ∞ Unlimited
                                </span>
                              ) : (
                                <Input
                                  type='number'
                                  min={0}
                                  value={tc.maxReferrals ?? 0}
                                  onChange={(e) =>
                                    handleTierConfigChange(
                                      tier,
                                      'maxReferrals',
                                      parseInt(e.target.value, 10) || 0
                                    )
                                  }
                                  className='w-16 h-8 text-xs text-center px-1'
                                />
                              )}
                            </TableCell>
                            <TableCell className='py-2.5'>
                              <Input
                                type='number'
                                min={0}
                                disabled={tier === 'BRONZE'}
                                value={tc.unlockThreshold}
                                onChange={(e) =>
                                  handleTierConfigChange(
                                    tier,
                                    'unlockThreshold',
                                    parseInt(e.target.value, 10) || 0
                                  )
                                }
                                className='w-16 h-8 text-xs text-center px-1'
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Save Controls Button */}
              <Button
                onClick={handleSaveConfig}
                disabled={isSavingConfig}
                className='w-full bg-[#00E5FF] hover:bg-cyan-400 text-black font-extrabold h-11 rounded-2xl shadow-[0_0_12px_rgba(0,229,255,0.2)] hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all'
              >
                {isSavingConfig ? (
                  <>
                    <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                    Saving Rules...
                  </>
                ) : (
                  'Save Config Rules'
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* SECTION 3 — Message Template Manager */}
        <div className='lg:col-span-3 space-y-6'>
          <Card className='bg-card/20 backdrop-blur-md border-border/80 shadow-xl overflow-hidden'>
            <CardHeader className='border-b border-border/40 pb-4 flex flex-row items-center justify-between gap-4'>
              <CardTitle className='text-lg font-bold flex items-center gap-2'>
                <CustomIcons.Clipboard size={16} />
                <span>Invite Templates</span>
              </CardTitle>
              <Button
                onClick={handleOpenCreateTemplate}
                size='sm'
                className='bg-teal-500 hover:bg-teal-400 text-white font-bold rounded-full gap-1 shadow-md hover:shadow-teal-500/20'
              >
                <Icons.add className='h-4 w-4' /> New Template
              </Button>
            </CardHeader>
            <CardContent className='p-6'>
              {templates.length === 0 ? (
                <div className='text-center py-12 border border-dashed border-border/50 rounded-2xl bg-muted/10'>
                  <p className='text-muted-foreground text-sm font-medium'>
                    No invite templates configured.
                  </p>
                  <p className='text-xs text-muted-foreground/80 mt-1'>
                    Create one to share with your partners.
                  </p>
                </div>
              ) : (
                <div className='grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2'>
                  {templates.map((tmpl) => {
                    const ch = CHANNEL_THEMES[tmpl.channel] || CHANNEL_THEMES.general;
                    return (
                      <div
                        key={tmpl.id}
                        className={`bg-muted/20 border ${tmpl.isDefault ? 'border-[#00E5FF]/40 shadow-[0_0_8px_rgba(0,229,255,0.05)]' : 'border-border/40'} rounded-2xl p-4 flex flex-col justify-between hover:border-border transition-all duration-300 relative group`}
                      >
                        <div>
                          <div className='flex items-center justify-between gap-2 mb-2'>
                            <span className='font-bold text-sm truncate group-hover:text-primary transition-colors'>
                              {tmpl.name}
                            </span>
                            <div className='flex items-center gap-1.5 flex-shrink-0'>
                              <Badge
                                className={`text-[10px] px-2 py-0.5 border ${ch.badge} capitalize`}
                              >
                                {(() => {
                                  const ChIcon = ch.Icon;
                                  return <ChIcon size={12} className='mr-1 inline-block' />;
                                })()}{' '}
                                {tmpl.channel}
                              </Badge>
                              {tmpl.isDefault && (
                                <Badge className='bg-[#00E5FF]/10 text-[#00E5FF] border-[#00E5FF]/30 text-[10px] px-2 py-0.5 font-semibold'>
                                  Default
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div className='text-xs text-muted-foreground bg-background/50 border border-border/40 p-2.5 rounded-xl font-mono line-clamp-4 select-none mb-3 relative overflow-hidden'>
                            {tmpl.body}
                          </div>
                        </div>

                        <div>
                          {/* Live preview quick tip */}
                          <div className='flex items-center justify-between gap-2 border-t border-border/20 pt-3'>
                            <div className='flex items-center gap-1 text-[10px] text-muted-foreground font-medium'>
                              <CustomIcons.Eye size={12} className='inline mr-1' />
                              <span>used {tmpl.usageCount} times</span>
                            </div>
                            <div className='flex items-center gap-1.5'>
                              <Button
                                variant='outline'
                                size='icon'
                                className='h-8 w-8 rounded-full border-border/60 hover:bg-muted/40'
                                title='Edit Template'
                                onClick={() => handleOpenEditTemplate(tmpl)}
                              >
                                <Icons.edit className='h-3.5 w-3.5' />
                              </Button>
                              <Button
                                variant='outline'
                                size='icon'
                                className='h-8 w-8 rounded-full border-border/60 hover:bg-muted/40 text-red-400 hover:text-red-300'
                                title='Delete Template'
                                onClick={() => handleDeleteTemplate(tmpl.id)}
                              >
                                <Icons.trash className='h-3.5 w-3.5' />
                              </Button>
                              <Button
                                size='sm'
                                variant='outline'
                                className='h-8 rounded-full bg-card/60 hover:bg-card border-border/60 font-bold text-xs gap-1'
                                onClick={() => handleCopyPreview(tmpl.body)}
                              >
                                <Icons.share className='h-3 w-3' /> Copy Preview
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* SECTION 4 — Partner Quota Overrides */}
      <Card className='bg-card/20 backdrop-blur-md border-border/80 shadow-xl overflow-hidden'>
        <CardHeader className='border-b border-border/40 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4'>
          <div>
            <CardTitle className='text-lg font-bold flex items-center gap-2'>
              <CustomIcons.Key size={16} />
              <span>Partner Quota Overrides</span>
            </CardTitle>
            <p className='text-xs text-muted-foreground mt-0.5'>
              Override default tier limit quota constraints on a per-partner basis.
            </p>
          </div>
          <div className='w-full md:w-72 relative'>
            <Icons.search className='absolute left-3 top-2.5 h-4 w-4 text-muted-foreground' />
            <Input
              type='text'
              placeholder='Search partner name, email...'
              value={partnerSearch}
              onChange={(e) => setPartnerSearch(e.target.value)}
              className='pl-9 bg-background/30 border-border/60'
            />
          </div>
        </CardHeader>
        <CardContent className='p-0'>
          {filteredPartners.length === 0 ? (
            <div className='text-center py-12'>
              <p className='text-muted-foreground text-sm font-medium'>
                No partners match search criteria.
              </p>
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <Table>
                <TableHeader className='bg-muted/10'>
                  <TableRow className='border-b border-border/50'>
                    <TableHead className='font-bold text-xs pl-6'>Partner</TableHead>
                    <TableHead className='font-bold text-xs'>Referral Code</TableHead>
                    <TableHead className='font-bold text-xs'>Tier</TableHead>
                    <TableHead className='font-bold text-xs text-center'>Usage</TableHead>
                    <TableHead className='font-bold text-xs'>Standard Cap</TableHead>
                    <TableHead className='font-bold text-xs w-[180px]'>Quota Override</TableHead>
                    <TableHead className='font-bold text-xs text-right pr-6'>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPartners.map((p) => {
                    const theme = TIER_THEMES[p.tier] || TIER_THEMES.BRONZE;
                    const tierLimit = config.tierConfig[p.tier]?.maxReferrals;
                    const standardLimitText = tierLimit === null ? '∞ Unlimited' : tierLimit;
                    const currentOverrideValue =
                      overrideInputs[p.id] !== undefined
                        ? overrideInputs[p.id]
                        : p.maxReferralsOverride === null
                          ? ''
                          : p.maxReferralsOverride.toString();

                    // Check if close to limit
                    const maxLimit =
                      p.maxReferralsOverride !== null ? p.maxReferralsOverride : tierLimit;
                    const isCloseToLimit = maxLimit !== null && maxLimit - p.totalReferrals <= 5;
                    const isAtOrOverLimit = maxLimit !== null && p.totalReferrals >= maxLimit;

                    return (
                      <TableRow
                        key={p.id}
                        className='border-b border-border/20 hover:bg-muted/5 transition-colors'
                      >
                        <TableCell className='py-3.5 pl-6'>
                          <div className='flex flex-col'>
                            <span className='font-bold text-sm'>
                              {p.name || 'Anonymous Partner'}
                            </span>
                            <span className='text-xs text-muted-foreground'>{p.email}</span>
                          </div>
                        </TableCell>
                        <TableCell className='py-3.5 font-mono text-xs'>{p.referralCode}</TableCell>
                        <TableCell className='py-3.5'>
                          <Badge
                            className={`${theme.badge} border font-bold text-[10px] px-2 py-0.5`}
                          >
                            {p.tier}
                          </Badge>
                        </TableCell>
                        <TableCell className='py-3.5 text-center'>
                          <div className='flex flex-col items-center justify-center'>
                            <span
                              className={`text-sm font-extrabold ${isAtOrOverLimit ? 'text-red-500' : isCloseToLimit ? 'text-yellow-500' : 'text-foreground'}`}
                            >
                              {p.totalReferrals}
                            </span>
                            {maxLimit !== null && (
                              <span className='text-[10px] text-muted-foreground mt-0.5'>
                                of {maxLimit} limit
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className='py-3.5 text-sm font-medium text-muted-foreground'>
                          {standardLimitText}
                        </TableCell>
                        <TableCell className='py-3.5'>
                          <Input
                            type='number'
                            min={0}
                            placeholder='Defaults to tier limit'
                            value={currentOverrideValue}
                            onChange={(e) => handleQuotaInputChange(p.id, e.target.value)}
                            className='h-8 text-xs font-semibold px-2 w-[160px]'
                          />
                        </TableCell>
                        <TableCell className='py-3.5 text-right pr-6'>
                          <Button
                            size='sm'
                            disabled={
                              savingPartnerId === p.id || overrideInputs[p.id] === undefined
                            }
                            onClick={() => handleSaveQuotaOverride(p.id)}
                            className='bg-teal-500 hover:bg-teal-400 text-white font-bold h-8 text-xs px-3 rounded-lg shadow-sm'
                          >
                            {savingPartnerId === p.id ? (
                              <Icons.spinner className='h-3 w-3 animate-spin' />
                            ) : (
                              'Save'
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CREATE/EDIT TEMPLATE DIALOG */}
      <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
        <DialogContent className='sm:max-w-[500px] bg-card border-border/80 shadow-2xl rounded-2xl'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold flex items-center gap-2'>
              {editingTemplateId ? (
                <>
                  <Icons.edit size={18} />
                  <span>Edit Invite Template</span>
                </>
              ) : (
                <>
                  <Icons.add size={18} />
                  <span>Create Invite Template</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground'>
              Design custom invitation messages for partners. Placeholders are auto-replaced when
              sent.
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-4 py-4'>
            <div className='space-y-1.5'>
              <Label htmlFor='tmpl-name' className='text-sm font-semibold'>
                Template Name
              </Label>
              <Input
                id='tmpl-name'
                placeholder='e.g., WhatsApp Main Invite, Email Discount'
                value={templateForm.name || ''}
                onChange={(e) => setTemplateForm((prev) => ({ ...prev, name: e.target.value }))}
                className='bg-background/40'
              />
            </div>

            <div className='grid grid-cols-2 gap-4'>
              <div className='space-y-1.5'>
                <Label htmlFor='tmpl-channel' className='text-sm font-semibold'>
                  Channel
                </Label>
                <Select
                  value={templateForm.channel}
                  onValueChange={(val: any) =>
                    setTemplateForm((prev) => ({ ...prev, channel: val }))
                  }
                >
                  <SelectTrigger id='tmpl-channel' className='bg-background/40'>
                    <SelectValue placeholder='Select Channel' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='general'>General Link</SelectItem>
                    <SelectItem value='email'>Email</SelectItem>
                    <SelectItem value='sms'>SMS</SelectItem>
                    <SelectItem value='whatsapp'>WhatsApp</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {templateForm.channel === 'email' && (
                <div className='space-y-1.5'>
                  <Label htmlFor='tmpl-subject' className='text-sm font-semibold'>
                    Email Subject
                  </Label>
                  <Input
                    id='tmpl-subject'
                    placeholder='Join FitLife AI!'
                    value={templateForm.subject || ''}
                    onChange={(e) =>
                      setTemplateForm((prev) => ({ ...prev, subject: e.target.value }))
                    }
                    className='bg-background/40'
                  />
                </div>
              )}
            </div>

            <div className='space-y-1.5'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='tmpl-body' className='text-sm font-semibold'>
                  Message Body
                </Label>
                <span className='text-[10px] text-muted-foreground'>
                  Supports markdown & placeholders
                </span>
              </div>
              <Textarea
                id='tmpl-body'
                rows={5}
                placeholder='Hey there! Join me on FitLife AI using my code {referralCode} and get customized plans!'
                value={templateForm.body || ''}
                onChange={(e) => setTemplateForm((prev) => ({ ...prev, body: e.target.value }))}
                className='bg-background/40 font-mono text-xs leading-relaxed resize-y'
              />
              <div className='flex flex-wrap gap-1 mt-1'>
                {['{referralCode}', '{partnerName}', '{appUrl}', '{planName}'].map((tag) => (
                  <button
                    key={tag}
                    type='button'
                    onClick={() =>
                      setTemplateForm((prev) => ({ ...prev, body: (prev.body || '') + tag }))
                    }
                    className='text-[10px] bg-muted hover:bg-muted/80 text-muted-foreground px-2 py-0.5 rounded font-mono border border-border/60 hover:text-foreground transition-colors'
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Live Preview */}
            <div className='p-3 bg-muted/30 border border-border/40 rounded-xl space-y-1'>
              <div className='text-[10px] font-bold text-muted-foreground uppercase tracking-wider'>
                Live Render Preview:
              </div>
              <div className='text-[11px] font-mono leading-normal text-foreground whitespace-pre-wrap select-all'>
                {templateForm.body
                  ? renderPreviewText(templateForm.body)
                  : 'Preview will display here...'}
              </div>
            </div>

            <div className='flex items-center gap-6 pt-2'>
              <div className='flex items-center gap-2'>
                <Switch
                  id='tmpl-isDefault'
                  checked={templateForm.isDefault || false}
                  onCheckedChange={(checked) =>
                    setTemplateForm((prev) => ({ ...prev, isDefault: checked }))
                  }
                />
                <Label htmlFor='tmpl-isDefault' className='text-xs font-semibold cursor-pointer'>
                  Set as Default Invite
                </Label>
              </div>

              <div className='flex items-center gap-2'>
                <Switch
                  id='tmpl-isActive'
                  checked={templateForm.isActive !== false}
                  onCheckedChange={(checked) =>
                    setTemplateForm((prev) => ({ ...prev, isActive: checked }))
                  }
                />
                <Label htmlFor='tmpl-isActive' className='text-xs font-semibold cursor-pointer'>
                  Active Template
                </Label>
              </div>
            </div>
          </div>

          <DialogFooter className='border-t border-border/20 pt-4'>
            <Button
              variant='outline'
              onClick={() => setIsTemplateDialogOpen(false)}
              className='rounded-xl'
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveTemplate}
              disabled={isSavingTemplate}
              className='bg-[#00E5FF] hover:bg-cyan-400 text-black font-extrabold rounded-xl shadow-md hover:shadow-cyan-500/20'
            >
              {isSavingTemplate ? (
                <>
                  <Icons.spinner className='mr-2 h-4 w-4 animate-spin' />
                  Saving...
                </>
              ) : (
                'Save Template'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
