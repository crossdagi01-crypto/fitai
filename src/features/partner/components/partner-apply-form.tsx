'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Users,
  TrendingUp,
  DollarSign,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Link2,
  ChevronRight,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Constants ─────────────────────────────────────────────────────────────

const CHANNELS = [
  { id: 'instagram', label: 'Instagram', icon: '📸', color: 'from-pink-500 to-rose-500' },
  { id: 'tiktok', label: 'TikTok', icon: '🎵', color: 'from-gray-900 to-gray-700' },
  { id: 'youtube', label: 'YouTube', icon: '▶️', color: 'from-red-500 to-red-600' },
  { id: 'twitter', label: 'Twitter/X', icon: '𝕏', color: 'from-gray-800 to-gray-900' },
  { id: 'facebook', label: 'Facebook', icon: '👥', color: 'from-blue-600 to-blue-700' },
  { id: 'blog', label: 'Blog / Website', icon: '✍️', color: 'from-purple-500 to-purple-600' },
  { id: 'podcast', label: 'Podcast', icon: '🎙️', color: 'from-orange-500 to-amber-500' },
  { id: 'email', label: 'Email List', icon: '📧', color: 'from-teal-500 to-emerald-500' }
];

const NICHES = [
  'Health & Fitness',
  'Nutrition & Diet',
  'Weight Loss',
  'Bodybuilding',
  'Running & Cardio',
  'Yoga & Mindfulness',
  'Lifestyle',
  'Wellness',
  'Sports Performance',
  'Rehabilitation'
];

const AGE_RANGES = ['13-17', '18-24', '25-34', '35-44', '45-54', '55+', 'Mixed'];

const TIER_CARDS = [
  {
    tier: 'BRONZE',
    rate: '15%',
    target: '0 referrals/mo',
    color: '#CD7F32',
    glow: 'shadow-amber-900/30'
  },
  {
    tier: 'SILVER',
    rate: '20%',
    target: '10 referrals/mo',
    color: '#C0C0C0',
    glow: 'shadow-slate-400/30'
  },
  {
    tier: 'GOLD',
    rate: '25%',
    target: '50 referrals/mo',
    color: '#FFD700',
    glow: 'shadow-yellow-400/30'
  },
  {
    tier: 'PLATINUM',
    rate: '30%',
    target: '200 referrals/mo',
    color: '#E5E4E2',
    glow: 'shadow-purple-400/30'
  }
];

const STEPS = [
  { title: 'About You', desc: 'Basic info & contact' },
  { title: 'Your Channels', desc: 'Social media presence' },
  { title: 'Your Audience', desc: 'Demographics & niche' },
  { title: 'Review', desc: 'Confirm & submit' }
];

// ─── Types ──────────────────────────────────────────────────────────────────

interface FormState {
  fullName: string;
  email: string;
  whyPartner: string;
  contentLinks: string[];
  channels: string[];
  followers: Record<string, string>;
  handles: Record<string, string>;
  audienceSize: string;
  ageRange: string;
  genderSplit: string;
  location: string;
  niches: string[];
  mediaKitUrl: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className='flex items-center gap-1 mb-6'>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className='flex items-center gap-1 flex-1'>
          <div
            className={cn(
              'h-1.5 flex-1 rounded-full transition-all duration-500',
              i < current
                ? 'bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]'
                : i === current
                  ? 'bg-gradient-to-r from-[#4F8EF7]/60 to-[#7B5EA7]/60'
                  : 'bg-white/10'
            )}
          />
        </div>
      ))}
    </div>
  );
}

function ChannelCard({
  channel,
  selected,
  onClick
}: {
  channel: (typeof CHANNELS)[0];
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      className={cn(
        'group relative w-full p-3 rounded-xl border text-left transition-all duration-200',
        selected
          ? 'border-[#4F8EF7]/60 bg-[#4F8EF7]/10 shadow-lg shadow-[#4F8EF7]/10'
          : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/8'
      )}
    >
      <div className='flex items-center gap-2.5'>
        <span className='text-xl leading-none'>{channel.icon}</span>
        <div className='flex-1 min-w-0'>
          <p className={cn('text-sm font-medium', selected ? 'text-white' : 'text-zinc-300')}>
            {channel.label}
          </p>
        </div>
        {selected && <CheckCircle2 size={15} className='text-[#4F8EF7] shrink-0' />}
      </div>
    </button>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function PartnerApplyForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [direction, setDirection] = useState(1);
  const [generatingInstant, setGeneratingInstant] = useState(false);

  async function handleInstantGenerate() {
    setGeneratingInstant(true);
    try {
      const res = await fetch('/api/partner/instant-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Your invite code has been generated!');
        router.refresh();
        window.location.reload();
      } else {
        toast.error(data.error || 'Failed to generate invite code');
      }
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setGeneratingInstant(false);
    }
  }

  const [form, setForm] = useState<FormState>({
    fullName: '',
    email: '',
    whyPartner: '',
    contentLinks: ['', '', ''],
    channels: [],
    followers: {},
    handles: {},
    audienceSize: '',
    ageRange: '25-34',
    genderSplit: '',
    location: '',
    niches: [],
    mediaKitUrl: ''
  });

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((p) => ({ ...p, [key]: value }));
  }

  function toggleChannel(id: string) {
    update(
      'channels',
      form.channels.includes(id) ? form.channels.filter((c) => c !== id) : [...form.channels, id]
    );
  }

  function toggleNiche(n: string) {
    update(
      'niches',
      form.niches.includes(n) ? form.niches.filter((x) => x !== n) : [...form.niches, n]
    );
  }

  function updateContentLink(idx: number, val: string) {
    const next = [...form.contentLinks];
    next[idx] = val;
    update('contentLinks', next);
  }

  function goNext() {
    if (!validateStep()) return;
    setDirection(1);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goPrev() {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  }

  function validateStep(): boolean {
    if (step === 0) {
      if (!form.fullName.trim()) {
        toast.error('Full name is required');
        return false;
      }
      if (!form.email.trim() || !form.email.includes('@')) {
        toast.error('Valid email is required');
        return false;
      }
      if (form.whyPartner.length < 50) {
        toast.error('Please write at least 50 characters about why you want to partner');
        return false;
      }
    }
    if (step === 1) {
      if (form.channels.length === 0) {
        toast.error('Select at least one promotion channel');
        return false;
      }
    }
    if (step === 2) {
      if (!form.audienceSize || parseInt(form.audienceSize) < 100) {
        toast.error('Please enter your estimated monthly reach (min 100)');
        return false;
      }
      if (!form.location.trim()) {
        toast.error('Primary audience location is required');
        return false;
      }
    }
    return true;
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await fetch('/api/partner/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          socialMediaHandles: {
            instagram: form.handles.instagram || undefined,
            tiktok: form.handles.tiktok || undefined,
            youtube: form.handles.youtube || undefined,
            twitter: form.handles.twitter || undefined,
            blog: form.handles.blog || form.handles.website || undefined
          },
          promotionChannels: form.channels,
          audienceDemographics: {
            size: parseInt(form.audienceSize) || 1000,
            ageRange: form.ageRange,
            interests: form.niches,
            location: form.location,
            genderSplit: form.genderSplit,
            followersPerChannel: form.followers
          },
          mediaKit: form.mediaKitUrl || undefined,
          description: `${form.whyPartner}\n\nContent links: ${form.contentLinks.filter(Boolean).join(', ')}`
        })
      });

      const data = await res.json();
      if (res.ok) {
        setSubmitted(true);
        toast.success('Application submitted successfully!');
      } else {
        toast.error(data.error || 'Failed to submit application');
      }
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success screen ─────────────────────────────────────────────────────
  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className='max-w-lg mx-auto text-center py-12 space-y-6'
      >
        <div className='relative mx-auto w-24 h-24'>
          <div className='absolute inset-0 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 opacity-20 animate-ping' />
          <div className='relative flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500'>
            <CheckCircle2 className='h-12 w-12 text-white' />
          </div>
        </div>
        <div>
          <h2 className='text-3xl font-bold text-white'>Application Submitted!</h2>
          <p className='mt-2 text-zinc-400'>
            We'll review your application within{' '}
            <strong className='text-white'>3–5 business days</strong> and notify you by email.
          </p>
        </div>
        <div className='p-4 rounded-xl bg-white/5 border border-white/10 text-sm text-zinc-400 text-left space-y-2'>
          <p className='font-medium text-white'>What happens next?</p>
          <p>1. Our team reviews your application and social media presence</p>
          <p>2. Admin customizes your referral code and commission tier</p>
          <p>3. You receive an approval email with your unique referral link</p>
          <p>4. Start earning up to 30% commission on every referral!</p>
        </div>
        <Button
          onClick={() => router.push('/dashboard/partner')}
          className='w-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white h-11 font-semibold'
        >
          Go to Partner Dashboard
        </Button>
      </motion.div>
    );
  }

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -40 : 40, opacity: 0 })
  };

  return (
    <div className='max-w-3xl mx-auto space-y-6'>
      {/* Hero header */}
      <div className='text-center space-y-3 pb-2'>
        <div className='inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#4F8EF7]/10 to-[#7B5EA7]/10 border border-[#4F8EF7]/20 text-xs font-semibold text-[#4F8EF7] uppercase tracking-wider'>
          <Sparkles size={12} />
          Partner Program
        </div>
        <h1 className='text-3xl md:text-4xl font-bold text-white'>
          Earn Up to{' '}
          <span className='bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] bg-clip-text text-transparent'>
            30% Commission
          </span>
        </h1>
        <p className='text-zinc-400 max-w-lg mx-auto text-sm'>
          Join Ethiopia's most advanced fitness affiliate program. Promote FitLife AI and earn real
          commissions paid directly to your mobile wallet.
        </p>
      </div>

      {/* Instant generation card */}
      <div className='p-6 rounded-2xl bg-gradient-to-r from-[#4F8EF7]/15 to-[#7B5EA7]/15 border border-[#4F8EF7]/30 shadow-lg relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4'>
        <div className='space-y-1.5 text-center md:text-left'>
          <h3 className='text-lg font-bold text-white flex items-center justify-center md:justify-start gap-2'>
            <Zap size={18} className='text-[#4F8EF7]' /> Instant Setup
          </h3>
          <p className='text-xs text-zinc-400 max-w-md'>
            Skip the application form and generate your custom referral code instantly at the{' '}
            <strong>BRONZE</strong> tier (15% commission).
          </p>
        </div>
        <Button
          onClick={handleInstantGenerate}
          disabled={generatingInstant}
          className='w-full md:w-auto bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] hover:opacity-95 text-white font-semibold rounded-xl h-10 px-5 shrink-0 transition-all shadow-md shadow-[#4F8EF7]/25'
        >
          {generatingInstant ? (
            <>
              <span className='h-3.5 w-3.5 mr-2 rounded-full border-2 border-white border-t-transparent animate-spin' />
              Generating...
            </>
          ) : (
            'Generate Code Instantly'
          )}
        </Button>
      </div>

      {/* Tier cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
        {TIER_CARDS.map((t) => (
          <div
            key={t.tier}
            className={cn(
              'p-3 rounded-xl bg-white/5 border border-white/10 text-center space-y-1',
              t.glow,
              'shadow-lg'
            )}
          >
            <div className='text-xs font-bold uppercase tracking-wider' style={{ color: t.color }}>
              {t.tier}
            </div>
            <div className='text-2xl font-black text-white'>{t.rate}</div>
            <div className='text-xs text-zinc-500'>{t.target}</div>
          </div>
        ))}
      </div>

      {/* Step indicator */}
      <div className='space-y-1'>
        <div className='flex items-center justify-between text-xs text-zinc-500 mb-2'>
          <span className='font-medium text-white'>{STEPS[step].title}</span>
          <span>
            Step {step + 1} of {STEPS.length}
          </span>
        </div>
        <StepIndicator current={step} total={STEPS.length} />
      </div>

      {/* Step content */}
      <div className='relative overflow-hidden rounded-2xl bg-[#111118] border border-white/10 min-h-[420px]'>
        <AnimatePresence custom={direction} mode='wait'>
          <motion.div
            key={step}
            custom={direction}
            variants={slideVariants}
            initial='enter'
            animate='center'
            exit='exit'
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className='p-6 space-y-5'
          >
            {/* ── STEP 0: About You ─────────────────────────────────── */}
            {step === 0 && (
              <>
                <div className='space-y-1'>
                  <h2 className='text-lg font-bold text-white'>About You</h2>
                  <p className='text-sm text-zinc-400'>
                    Tell us about yourself so we can review your application
                  </p>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div className='space-y-1.5'>
                    <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                      Full Name *
                    </Label>
                    <Input
                      value={form.fullName}
                      onChange={(e) => update('fullName', e.target.value)}
                      placeholder='Dagmawi Alemu'
                      className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50'
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                      Email *
                    </Label>
                    <Input
                      type='email'
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                      placeholder='you@gmail.com'
                      className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50'
                    />
                  </div>
                </div>
                <div className='space-y-1.5'>
                  <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                    Why do you want to partner with FitLife AI? *
                  </Label>
                  <Textarea
                    value={form.whyPartner}
                    onChange={(e) => update('whyPartner', e.target.value)}
                    placeholder='Tell us about your audience, your content style, and how you plan to promote FitLife AI. What makes you a great fit? (min 50 characters)'
                    rows={5}
                    className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50 resize-none'
                  />
                  <div className='flex justify-between text-xs'>
                    <span
                      className={cn(
                        'text-zinc-500',
                        form.whyPartner.length >= 50 && 'text-emerald-400'
                      )}
                    >
                      {form.whyPartner.length >= 50 ? '✓' : `${form.whyPartner.length}/50 min`}
                    </span>
                    <span className='text-zinc-600'>{form.whyPartner.length}/1000</span>
                  </div>
                </div>
                <div className='space-y-2'>
                  <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                    Sample Content Links (paste 1–3 links to your best posts)
                  </Label>
                  {form.contentLinks.map((link, i) => (
                    <div key={i} className='flex items-center gap-2'>
                      <Link2 size={14} className='text-zinc-500 shrink-0' />
                      <Input
                        value={link}
                        onChange={(e) => updateContentLink(i, e.target.value)}
                        placeholder={`https://instagram.com/p/example-post-${i + 1}`}
                        className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50 text-sm h-8'
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* ── STEP 1: Channels ──────────────────────────────────── */}
            {step === 1 && (
              <>
                <div className='space-y-1'>
                  <h2 className='text-lg font-bold text-white'>Your Channels *</h2>
                  <p className='text-sm text-zinc-400'>
                    Select all platforms where you promote content
                  </p>
                </div>
                <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
                  {CHANNELS.map((ch) => (
                    <ChannelCard
                      key={ch.id}
                      channel={ch}
                      selected={form.channels.includes(ch.id)}
                      onClick={() => toggleChannel(ch.id)}
                    />
                  ))}
                </div>

                {form.channels.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='space-y-3 pt-2'
                  >
                    <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                      Handles & Follower Counts
                    </Label>
                    <div className='space-y-2'>
                      {form.channels.map((chId) => {
                        const ch = CHANNELS.find((c) => c.id === chId)!;
                        return (
                          <div key={chId} className='flex items-center gap-2'>
                            <span className='text-lg leading-none w-6 shrink-0'>{ch.icon}</span>
                            <Input
                              value={form.handles[chId] || ''}
                              onChange={(e) =>
                                update('handles', { ...form.handles, [chId]: e.target.value })
                              }
                              placeholder={`@handle or URL`}
                              className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 h-8 text-sm flex-1'
                            />
                            <Input
                              type='number'
                              value={form.followers[chId] || ''}
                              onChange={(e) =>
                                update('followers', { ...form.followers, [chId]: e.target.value })
                              }
                              placeholder='Followers'
                              className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 h-8 text-sm w-28 shrink-0'
                            />
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                <div className='space-y-1.5'>
                  <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                    Media Kit URL (optional)
                  </Label>
                  <Input
                    value={form.mediaKitUrl}
                    onChange={(e) => update('mediaKitUrl', e.target.value)}
                    placeholder='https://drive.google.com/your-media-kit'
                    className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50'
                  />
                  <p className='text-xs text-zinc-600'>
                    Google Drive, Dropbox, or any shareable link to your media kit PDF
                  </p>
                </div>
              </>
            )}

            {/* ── STEP 2: Audience ──────────────────────────────────── */}
            {step === 2 && (
              <>
                <div className='space-y-1'>
                  <h2 className='text-lg font-bold text-white'>Your Audience</h2>
                  <p className='text-sm text-zinc-400'>Help us understand who you reach</p>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                  <div className='space-y-1.5'>
                    <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                      Total Monthly Reach *
                    </Label>
                    <Input
                      type='number'
                      value={form.audienceSize}
                      onChange={(e) => update('audienceSize', e.target.value)}
                      placeholder='e.g. 50000'
                      className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50'
                    />
                    <p className='text-xs text-zinc-600'>
                      Combined across all channels (unique people per month)
                    </p>
                  </div>
                  <div className='space-y-1.5'>
                    <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                      Primary Location *
                    </Label>
                    <Input
                      value={form.location}
                      onChange={(e) => update('location', e.target.value)}
                      placeholder='Ethiopia, Kenya, US...'
                      className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50'
                    />
                  </div>
                </div>

                <div className='space-y-2'>
                  <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                    Primary Age Range
                  </Label>
                  <div className='flex flex-wrap gap-2'>
                    {AGE_RANGES.map((r) => (
                      <button
                        key={r}
                        type='button'
                        onClick={() => update('ageRange', r)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                          form.ageRange === r
                            ? 'bg-[#4F8EF7]/20 border-[#4F8EF7]/50 text-[#4F8EF7]'
                            : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20'
                        )}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className='space-y-2'>
                  <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                    Content Niche (select all that apply)
                  </Label>
                  <div className='flex flex-wrap gap-2'>
                    {NICHES.map((n) => (
                      <button
                        key={n}
                        type='button'
                        onClick={() => toggleNiche(n)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                          form.niches.includes(n)
                            ? 'bg-[#7B5EA7]/20 border-[#7B5EA7]/50 text-[#a78bd4]'
                            : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20'
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <Label className='text-zinc-300 text-xs font-semibold uppercase tracking-wide'>
                    Gender Split (optional)
                  </Label>
                  <Input
                    value={form.genderSplit}
                    onChange={(e) => update('genderSplit', e.target.value)}
                    placeholder='e.g. 70% Female, 30% Male'
                    className='bg-white/5 border-white/10 text-white placeholder:text-zinc-600 focus:border-[#4F8EF7]/50'
                  />
                </div>
              </>
            )}

            {/* ── STEP 3: Review ────────────────────────────────────── */}
            {step === 3 && (
              <>
                <div className='space-y-1'>
                  <h2 className='text-lg font-bold text-white'>Review & Submit</h2>
                  <p className='text-sm text-zinc-400'>Please confirm your application details</p>
                </div>
                <div className='space-y-3'>
                  {[
                    { label: 'Name', value: form.fullName },
                    { label: 'Email', value: form.email },
                    {
                      label: 'Channels',
                      value: form.channels
                        .map((c) => CHANNELS.find((x) => x.id === c)?.label)
                        .join(', ')
                    },
                    {
                      label: 'Monthly Reach',
                      value: parseInt(form.audienceSize || '0').toLocaleString() + ' people'
                    },
                    { label: 'Location', value: form.location },
                    { label: 'Age Range', value: form.ageRange },
                    { label: 'Niches', value: form.niches.join(', ') || 'Not specified' }
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className='flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/5'
                    >
                      <span className='text-xs font-semibold text-zinc-500 uppercase tracking-wide w-28 shrink-0 pt-0.5'>
                        {label}
                      </span>
                      <span className='text-sm text-white'>{value || '—'}</span>
                    </div>
                  ))}
                </div>
                <div className='p-4 rounded-xl bg-gradient-to-br from-[#4F8EF7]/10 to-[#7B5EA7]/10 border border-[#4F8EF7]/20 space-y-2'>
                  <div className='flex items-center gap-2'>
                    <Zap size={14} className='text-[#4F8EF7]' />
                    <span className='text-sm font-semibold text-white'>
                      What happens after submission?
                    </span>
                  </div>
                  <ul className='text-xs text-zinc-400 space-y-1 list-none'>
                    <li className='flex items-center gap-2'>
                      <ChevronRight size={10} className='text-[#4F8EF7]' /> Admin reviews within 3–5
                      business days
                    </li>
                    <li className='flex items-center gap-2'>
                      <ChevronRight size={10} className='text-[#4F8EF7]' /> Customized referral code
                      created for you
                    </li>
                    <li className='flex items-center gap-2'>
                      <ChevronRight size={10} className='text-[#4F8EF7]' /> Approval email with your
                      unique link & commission rate
                    </li>
                    <li className='flex items-center gap-2'>
                      <ChevronRight size={10} className='text-[#4F8EF7]' /> Start earning —
                      commissions paid to Telebirr/bank
                    </li>
                  </ul>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation buttons */}
      <div className='flex gap-3'>
        {step > 0 && (
          <Button
            type='button'
            onClick={goPrev}
            variant='outline'
            className='flex-1 h-11 border-white/10 bg-white/5 text-white hover:bg-white/10 gap-2'
          >
            <ArrowLeft size={15} />
            Back
          </Button>
        )}
        {step < STEPS.length - 1 ? (
          <Button
            type='button'
            onClick={goNext}
            className='flex-1 h-11 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white font-semibold gap-2 hover:opacity-95'
          >
            Continue
            <ArrowRight size={15} />
          </Button>
        ) : (
          <Button
            type='button'
            onClick={handleSubmit}
            disabled={submitting}
            className='flex-1 h-11 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white font-semibold gap-2 hover:opacity-95 disabled:opacity-60'
          >
            {submitting ? (
              <>
                <span className='h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin' />
                Submitting...
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Submit Application
              </>
            )}
          </Button>
        )}
      </div>

      {/* Benefits strip */}
      <div className='grid grid-cols-3 gap-3 text-center pt-2'>
        {[
          { icon: DollarSign, label: 'Up to 30% commission', sub: 'Per paying referral' },
          { icon: TrendingUp, label: 'Real-time analytics', sub: 'Track every click' },
          { icon: Users, label: 'Marketing assets', sub: 'Banners, copy & more' }
        ].map(({ icon: Icon, label, sub }) => (
          <div key={label} className='space-y-1'>
            <div className='mx-auto w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center'>
              <Icon size={16} className='text-[#4F8EF7]' />
            </div>
            <p className='text-xs font-semibold text-zinc-300'>{label}</p>
            <p className='text-xs text-zinc-600'>{sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
