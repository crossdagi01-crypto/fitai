'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  CheckCircle2,
  XCircle,
  Clock,
  User,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Hash,
  Percent,
  Trophy,
  Users,
  Globe,
  RefreshCw,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

interface AudienceDemographics {
  size: number;
  ageRange: string;
  location: string;
  genderSplit?: string;
  niches?: string[];
  followersPerChannel?: Record<string, string>;
}

interface Application {
  id: string;
  fullName: string;
  email: string;
  description: string;
  promotionChannels: string[];
  socialMediaHandles?: Record<string, string>;
  audienceDemographics: AudienceDemographics | null;
  mediaKitUrl?: string;
  status: string;
  createdAt: string;
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  user: {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
  };
}

interface ReviewForm {
  tier: string;
  commissionRate: string;
  customReferralCode: string;
  notes: string;
  rejectReason: string;
}

// ─── Tier Config ────────────────────────────────────────────────────────────

const TIER_CONFIG = {
  BRONZE: {
    color: 'text-amber-600',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    rate: 15
  },
  SILVER: {
    color: 'text-slate-400',
    bg: 'bg-slate-500/10',
    border: 'border-slate-500/20',
    rate: 20
  },
  GOLD: {
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/20',
    rate: 25
  },
  PLATINUM: {
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/20',
    rate: 30
  }
} as const;

const CHANNEL_ICONS: Record<string, string> = {
  instagram: '📸',
  tiktok: '🎵',
  youtube: '▶️',
  twitter: '𝕏',
  facebook: '👥',
  blog: '✍️',
  podcast: '🎙️',
  email: '📧',
  website: '🌐'
};

function generateCodeSuggestion(name: string): string {
  const clean = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .substring(0, 10);
  return clean || 'PARTNER';
}

// ─── Application Card ───────────────────────────────────────────────────────

function ApplicationCard({
  app,
  onAction,
  processing
}: {
  app: Application;
  onAction: (id: string, action: 'approve' | 'reject', form: ReviewForm) => void;
  processing: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [reviewForm, setReviewForm] = useState<ReviewForm>({
    tier: 'BRONZE',
    commissionRate: '15',
    customReferralCode: generateCodeSuggestion(app.fullName),
    notes: '',
    rejectReason: ''
  });
  const [showRejectInput, setShowRejectInput] = useState(false);

  function updateTier(tier: string) {
    const rate = TIER_CONFIG[tier as keyof typeof TIER_CONFIG]?.rate ?? 15;
    setReviewForm((p) => ({ ...p, tier, commissionRate: String(rate) }));
  }

  const reach = app.audienceDemographics?.size ?? 0;
  const isPending = app.status === 'pending';

  return (
    <Card
      className={cn(
        'border transition-all duration-200',
        isPending ? 'border-white/10 bg-[#111118]' : 'border-white/5 bg-[#0D0D12]'
      )}
    >
      <CardContent className='p-0'>
        {/* Header row */}
        <div className='p-4 flex items-start gap-3'>
          {/* Avatar */}
          <div className='h-10 w-10 rounded-full bg-gradient-to-br from-[#4F8EF7]/30 to-[#7B5EA7]/30 border border-white/10 flex items-center justify-center shrink-0 text-sm font-bold text-white'>
            {app.fullName.charAt(0).toUpperCase()}
          </div>

          {/* Info */}
          <div className='flex-1 min-w-0'>
            <div className='flex items-center gap-2 flex-wrap'>
              <span className='font-semibold text-white'>{app.fullName}</span>
              <span className='text-xs text-zinc-500'>{app.email}</span>
              {app.status === 'approved' && (
                <Badge className='bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-xs'>
                  <CheckCircle2 size={10} className='mr-1' /> Approved
                </Badge>
              )}
              {app.status === 'rejected' && (
                <Badge
                  variant='destructive'
                  className='text-xs bg-red-500/15 text-red-400 border-red-500/20'
                >
                  <XCircle size={10} className='mr-1' /> Rejected
                </Badge>
              )}
              {app.status === 'pending' && (
                <Badge className='bg-amber-500/15 text-amber-400 border-amber-500/20 text-xs'>
                  <Clock size={10} className='mr-1' /> Pending Review
                </Badge>
              )}
            </div>
            <div className='flex flex-wrap gap-1.5 mt-1.5'>
              {app.promotionChannels.map((ch) => (
                <span
                  key={ch}
                  className='inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/8 text-xs text-zinc-400'
                >
                  {CHANNEL_ICONS[ch] ?? '📱'} {ch}
                </span>
              ))}
              {reach > 0 && (
                <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400'>
                  <Users size={10} /> {reach.toLocaleString()} reach
                </span>
              )}
            </div>
            <p className='text-xs text-zinc-500 mt-1'>
              Applied{' '}
              {new Date(app.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}
            </p>
          </div>

          {/* Expand toggle */}
          <button
            onClick={() => setExpanded((e) => !e)}
            className='p-1.5 rounded-lg bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0'
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Expanded detail */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className='overflow-hidden border-t border-white/5'
            >
              <div className='p-4 space-y-4'>
                {/* Description */}
                <div>
                  <p className='text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5'>
                    Application Statement
                  </p>
                  <p className='text-sm text-zinc-300 leading-relaxed'>{app.description}</p>
                </div>

                {/* Social handles */}
                {app.socialMediaHandles && Object.values(app.socialMediaHandles).some(Boolean) && (
                  <div>
                    <p className='text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5'>
                      Social Media Handles
                    </p>
                    <div className='flex flex-wrap gap-2'>
                      {Object.entries(app.socialMediaHandles)
                        .filter(([, v]) => v)
                        .map(([platform, handle]) => (
                          <a
                            key={platform}
                            href={
                              handle?.startsWith('http')
                                ? handle
                                : `https://${platform}.com/${handle?.replace('@', '')}`
                            }
                            target='_blank'
                            rel='noopener noreferrer'
                            className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors'
                          >
                            {CHANNEL_ICONS[platform] ?? '🔗'} {handle}
                            <ExternalLink size={10} />
                          </a>
                        ))}
                    </div>
                  </div>
                )}

                {/* Audience details */}
                {app.audienceDemographics && (
                  <div>
                    <p className='text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5'>
                      Audience Details
                    </p>
                    <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
                      {[
                        {
                          label: 'Monthly Reach',
                          value: app.audienceDemographics.size?.toLocaleString()
                        },
                        { label: 'Age Range', value: app.audienceDemographics.ageRange },
                        { label: 'Location', value: app.audienceDemographics.location },
                        { label: 'Gender', value: app.audienceDemographics.genderSplit ?? '—' }
                      ].map(({ label, value }) => (
                        <div
                          key={label}
                          className='p-2 rounded-lg bg-white/5 border border-white/5'
                        >
                          <p className='text-xs text-zinc-500'>{label}</p>
                          <p className='text-sm font-medium text-white mt-0.5'>{value || '—'}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Media kit link */}
                {app.mediaKitUrl && (
                  <div>
                    <a
                      href={app.mediaKitUrl}
                      target='_blank'
                      rel='noopener noreferrer'
                      className='inline-flex items-center gap-1.5 text-xs text-[#4F8EF7] hover:underline'
                    >
                      <Globe size={12} /> View Media Kit <ExternalLink size={10} />
                    </a>
                  </div>
                )}

                {/* ── Admin review form (pending only) ─────────────── */}
                {isPending && (
                  <div className='space-y-4 pt-2 border-t border-white/5'>
                    <p className='text-xs font-semibold text-white uppercase tracking-wide flex items-center gap-2'>
                      <Sparkles size={12} className='text-[#4F8EF7]' />
                      Admin Review
                    </p>

                    <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                      {/* Tier selector */}
                      <div className='space-y-1.5'>
                        <Label className='text-zinc-400 text-xs flex items-center gap-1'>
                          <Trophy size={10} /> Assign Tier
                        </Label>
                        <Select value={reviewForm.tier} onValueChange={updateTier}>
                          <SelectTrigger className='h-8 text-xs bg-white/5 border-white/10 text-white'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className='bg-zinc-900 border-white/10'>
                            {Object.entries(TIER_CONFIG).map(([tier, cfg]) => (
                              <SelectItem
                                key={tier}
                                value={tier}
                                className='text-xs text-white focus:bg-white/10'
                              >
                                <span className={cfg.color}>{tier}</span> ({cfg.rate}%)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Commission rate */}
                      <div className='space-y-1.5'>
                        <Label className='text-zinc-400 text-xs flex items-center gap-1'>
                          <Percent size={10} /> Commission %
                        </Label>
                        <div className='flex items-center gap-1.5'>
                          <Input
                            type='number'
                            min={5}
                            max={50}
                            value={reviewForm.commissionRate}
                            onChange={(e) =>
                              setReviewForm((p) => ({ ...p, commissionRate: e.target.value }))
                            }
                            className='h-8 text-xs bg-white/5 border-white/10 text-white w-full'
                          />
                          <span className='text-xs text-zinc-500'>%</span>
                        </div>
                      </div>

                      {/* Custom referral code */}
                      <div className='space-y-1.5'>
                        <Label className='text-zinc-400 text-xs flex items-center gap-1'>
                          <Hash size={10} /> Referral Code
                        </Label>
                        <div className='flex items-center gap-1.5'>
                          <Input
                            value={reviewForm.customReferralCode}
                            onChange={(e) =>
                              setReviewForm((p) => ({
                                ...p,
                                customReferralCode: e.target.value
                                  .toUpperCase()
                                  .replace(/[^A-Z0-9_]/g, '')
                              }))
                            }
                            placeholder='DAGMAWI20'
                            className='h-8 text-xs bg-white/5 border-white/10 text-white font-mono uppercase'
                          />
                          <button
                            type='button'
                            title='Regenerate suggestion'
                            onClick={() =>
                              setReviewForm((p) => ({
                                ...p,
                                customReferralCode:
                                  generateCodeSuggestion(app.fullName) +
                                  Math.floor(Math.random() * 90 + 10)
                              }))
                            }
                            className='p-1.5 rounded-md bg-white/5 border border-white/10 text-zinc-400 hover:text-white transition-colors'
                          >
                            <RefreshCw size={12} />
                          </button>
                        </div>
                        <p className='text-xs text-zinc-600 font-mono'>
                          /ref/{reviewForm.customReferralCode || 'CODE'}
                        </p>
                      </div>
                    </div>

                    {/* Notes */}
                    <div className='space-y-1.5'>
                      <Label className='text-zinc-400 text-xs'>Admin Notes (optional)</Label>
                      <Textarea
                        value={reviewForm.notes}
                        onChange={(e) => setReviewForm((p) => ({ ...p, notes: e.target.value }))}
                        placeholder='Internal notes about this partner...'
                        rows={2}
                        className='text-xs bg-white/5 border-white/10 text-white placeholder:text-zinc-600 resize-none'
                      />
                    </div>

                    {/* Actions */}
                    <div className='flex gap-2'>
                      <Button
                        size='sm'
                        onClick={() => onAction(app.id, 'approve', reviewForm)}
                        disabled={processing === app.id || !reviewForm.customReferralCode}
                        className='flex-1 h-8 text-xs bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:opacity-90 gap-1.5 font-semibold'
                      >
                        {processing === app.id ? (
                          <span className='h-3 w-3 rounded-full border border-white border-t-transparent animate-spin' />
                        ) : (
                          <CheckCircle2 size={13} />
                        )}
                        Approve as {reviewForm.tier}
                      </Button>

                      {!showRejectInput ? (
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => setShowRejectInput(true)}
                          disabled={processing === app.id}
                          className='h-8 text-xs border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 gap-1'
                        >
                          <XCircle size={13} /> Reject
                        </Button>
                      ) : (
                        <div className='flex gap-1.5 flex-1'>
                          <Input
                            value={reviewForm.rejectReason}
                            onChange={(e) =>
                              setReviewForm((p) => ({ ...p, rejectReason: e.target.value }))
                            }
                            placeholder='Reason for rejection...'
                            className='h-8 text-xs bg-white/5 border-red-500/20 text-white placeholder:text-zinc-600 flex-1'
                          />
                          <Button
                            size='sm'
                            variant='outline'
                            onClick={() => onAction(app.id, 'reject', reviewForm)}
                            disabled={processing === app.id}
                            className='h-8 text-xs border-red-500/30 text-red-400 hover:bg-red-500/15 shrink-0'
                          >
                            Confirm
                          </Button>
                          <Button
                            size='sm'
                            variant='ghost'
                            onClick={() => setShowRejectInput(false)}
                            className='h-8 text-xs text-zinc-500 shrink-0'
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Approved: show referral link */}
                {app.status === 'approved' && app.reviewNotes && (
                  <div className='p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-xs text-zinc-400'>
                    <span className='font-medium text-zinc-300'>Review notes: </span>
                    {app.reviewNotes}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function AdminPartnerApplications() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [processing, setProcessing] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  async function loadApplications() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/partners/approve?status=${statusFilter}&limit=50`);
      const data = await res.json();
      setApplications(data.applications ?? []);
      setTotal(data.total ?? 0);
    } catch {
      toast.error('Failed to load applications');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, [statusFilter]);

  async function handleAction(appId: string, action: 'approve' | 'reject', form: ReviewForm) {
    if (action === 'approve' && !form.customReferralCode.trim()) {
      toast.error('Referral code is required to approve');
      return;
    }

    setProcessing(appId);
    try {
      const res = await fetch('/api/admin/partners/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: appId,
          action,
          tier: form.tier,
          commissionRate: parseFloat(form.commissionRate) / 100,
          customReferralCode: form.customReferralCode.trim(),
          notes: form.notes || undefined,
          reason: form.rejectReason || undefined
        })
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(
          action === 'approve'
            ? `✅ Partner approved! Referral code: ${form.customReferralCode}`
            : '❌ Application rejected'
        );
        loadApplications();
      } else {
        toast.error(data.error || 'Action failed');
      }
    } catch {
      toast.error('Network error');
    } finally {
      setProcessing(null);
    }
  }

  const filtered = search
    ? applications.filter(
        (a) =>
          a.fullName.toLowerCase().includes(search.toLowerCase()) ||
          a.email.toLowerCase().includes(search.toLowerCase())
      )
    : applications;

  const statusCounts = { pending: 0, approved: 0, rejected: 0 };

  return (
    <div className='space-y-5'>
      {/* Header */}
      <div className='flex items-center justify-between gap-4'>
        <div>
          <h2 className='text-xl font-bold text-white'>Partner Applications</h2>
          <p className='text-sm text-zinc-500 mt-0.5'>
            Review and approve new partnership requests
          </p>
        </div>
        <Button
          size='sm'
          variant='outline'
          onClick={loadApplications}
          className='h-8 border-white/10 bg-white/5 text-zinc-400 hover:text-white gap-1.5'
        >
          <RefreshCw size={13} /> Refresh
        </Button>
      </div>

      {/* Filter tabs */}
      <div className='flex items-center gap-3'>
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <TabsList className='bg-white/5 border border-white/10 h-8'>
            {(['pending', 'approved', 'rejected'] as const).map((s) => (
              <TabsTrigger
                key={s}
                value={s}
                className='text-xs h-6 capitalize data-[state=active]:bg-white/10 data-[state=active]:text-white text-zinc-500'
              >
                {s}
                {s === statusFilter && total > 0 && (
                  <span className='ml-1.5 px-1.5 py-0.5 rounded-full bg-[#4F8EF7]/20 text-[#4F8EF7] text-xs leading-none'>
                    {total}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='Search by name or email...'
          className='h-8 text-xs bg-white/5 border-white/10 text-white placeholder:text-zinc-600 max-w-64'
        />
      </div>

      {/* List */}
      {loading ? (
        <div className='space-y-3'>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className='h-20 animate-pulse bg-white/5 rounded-xl border border-white/5'
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className='py-16 text-center'>
          <Clock size={32} className='mx-auto text-zinc-700 mb-3' />
          <p className='text-sm text-zinc-500'>No {statusFilter} applications</p>
        </div>
      ) : (
        <div className='space-y-3'>
          {filtered.map((app) => (
            <ApplicationCard
              key={app.id}
              app={app}
              onAction={handleAction}
              processing={processing}
            />
          ))}
        </div>
      )}
    </div>
  );
}
