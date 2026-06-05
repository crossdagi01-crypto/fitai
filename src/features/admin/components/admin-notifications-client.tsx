'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  IconSend,
  IconBell,
  IconPlus,
  IconTrash,
  IconLoader,
  IconUser,
  IconDeviceFloppy,
  IconUsers,
  IconMail,
  IconHistory,
  IconTrendingUp,
  IconCalendarStats,
  IconInfoCircle
} from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CustomIcons } from '@/components/custom-icons';

// Types matching system
type Category = 'STREAK' | 'WORKOUT' | 'DIET' | 'BILLING' | 'SYSTEM' | 'ALERT' | 'PROMOTION';
type TargetGroup = 'ALL' | 'PLAN' | 'USER';

interface ActionItem {
  label: string;
  url: string;
  primary?: boolean;
}

interface AuditLogItem {
  id: string;
  createdAt: string;
  adminEmail: string;
  adminName: string;
  details: {
    title: string;
    category: string;
    targetGroup: string;
    targetPlan?: string;
    targetEmail?: string;
    recipientCount: number;
  };
}

const CATEGORY_STYLES: Record<
  Category,
  { bg: string; text: string; Icon: React.ComponentType<any> }
> = {
  STREAK: { bg: 'bg-orange-500/10', text: 'text-orange-400', Icon: CustomIcons.StreakFlame },
  WORKOUT: { bg: 'bg-blue-500/10', text: 'text-blue-400', Icon: CustomIcons.Strength },
  DIET: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', Icon: CustomIcons.Nutrition },
  BILLING: { bg: 'bg-purple-500/10', text: 'text-purple-400', Icon: CustomIcons.Finance },
  SYSTEM: { bg: 'bg-zinc-500/10', text: 'text-zinc-400', Icon: CustomIcons.Shield },
  ALERT: { bg: 'bg-red-500/10', text: 'text-red-400', Icon: CustomIcons.Status.Orange },
  PROMOTION: { bg: 'bg-amber-500/10', text: 'text-amber-400', Icon: CustomIcons.Bulb }
};

export function AdminNotificationsClient() {
  // Form states
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Category>('SYSTEM');
  const [targetGroup, setTargetGroup] = useState<TargetGroup>('ALL');
  const [targetPlan, setTargetPlan] = useState<'FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE'>('FREE');
  const [targetEmail, setTargetEmail] = useState('');
  const [actions, setActions] = useState<ActionItem[]>([]);

  // Action builder states
  const [actionLabel, setActionLabel] = useState('');
  const [actionUrl, setActionUrl] = useState('');
  const [actionPrimary, setActionPrimary] = useState(false);

  // Status states
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<AuditLogItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  // Load dispatch history from audit logs
  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/admin/audit-logs?action=BROADCAST_NOTIFICATION&pageSize=15');
      if (!res.ok) throw new Error('Failed to load broadcast history');
      const data = await res.json();
      setHistory(data.data || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleAddAction = () => {
    if (!actionLabel.trim() || !actionUrl.trim()) {
      toast.error('Button label and URL are required');
      return;
    }
    // Limit to 2 actions to match compact design
    if (actions.length >= 2) {
      toast.error('Maximum 2 actions allowed');
      return;
    }
    setActions([...actions, { label: actionLabel, url: actionUrl, primary: actionPrimary }]);
    setActionLabel('');
    setActionUrl('');
    setActionPrimary(false);
  };

  const handleRemoveAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error('Notification Title and Message Body are required');
      return;
    }
    if (targetGroup === 'USER' && !targetEmail.trim()) {
      toast.error('User email is required');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/admin/notifications/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          body,
          category,
          targetGroup,
          targetPlan: targetGroup === 'PLAN' ? targetPlan : undefined,
          targetEmail: targetGroup === 'USER' ? targetEmail : undefined,
          actions: actions.length > 0 ? actions : null
        })
      });

      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.error || 'Failed to dispatch broadcast');
      }

      toast.success(resData.message || 'Notification broadcasted successfully!');

      // Reset form
      setTitle('');
      setBody('');
      setCategory('SYSTEM');
      setTargetGroup('ALL');
      setTargetEmail('');
      setActions([]);

      // Invalidate/reload history
      fetchHistory();
    } catch (err: any) {
      toast.error(err.message || 'Failed to broadcast notification');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className='space-y-6'>
      {/* Page Header */}
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>Alert Dispatcher</h1>
        <p className='text-sm text-muted-foreground mt-1'>
          Draft and broadcast instant targeted notification banners containing custom markdown copy
          & action hooks.
        </p>
      </div>

      <div className='grid gap-6 lg:grid-cols-5'>
        {/* Left Column - Dispatch Form (3 cols) */}
        <div className='lg:col-span-3 space-y-6'>
          <Card className='bg-zinc-950/40 border-zinc-800 shadow-xl'>
            <CardHeader>
              <CardTitle className='text-lg font-bold text-zinc-100 flex items-center gap-2'>
                <IconBell className='h-5 w-5 text-violet-500' />
                Draft System Alert
              </CardTitle>
              <CardDescription className='text-zinc-400'>
                Choose targets, set alert category tags, and deploy alerts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBroadcast} className='space-y-5'>
                {/* Target Group Selector */}
                <div className='space-y-2'>
                  <Label className='text-sm font-semibold text-zinc-300'>Target Audience *</Label>
                  <div className='grid grid-cols-3 gap-2'>
                    <button
                      type='button'
                      onClick={() => setTargetGroup('ALL')}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-sm transition-all duration-200 ${
                        targetGroup === 'ALL'
                          ? 'border-violet-500 bg-violet-500/10 text-violet-300'
                          : 'border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <IconUsers className='h-5 w-5 mb-1' />
                      All Users
                    </button>
                    <button
                      type='button'
                      onClick={() => setTargetGroup('PLAN')}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-sm transition-all duration-200 ${
                        targetGroup === 'PLAN'
                          ? 'border-violet-500 bg-violet-500/10 text-violet-300'
                          : 'border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <IconUser className='h-5 w-5 mb-1' />
                      By Plan Tier
                    </button>
                    <button
                      type='button'
                      onClick={() => setTargetGroup('USER')}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-sm transition-all duration-200 ${
                        targetGroup === 'USER'
                          ? 'border-violet-500 bg-violet-500/10 text-violet-300'
                          : 'border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                      }`}
                    >
                      <IconMail className='h-5 w-5 mb-1' />
                      Specific Email
                    </button>
                  </div>
                </div>

                {/* Conditional Target Options */}
                <AnimatePresence mode='wait'>
                  {targetGroup === 'PLAN' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className='space-y-2 overflow-hidden'
                    >
                      <Label htmlFor='targetPlan' className='text-sm font-semibold text-zinc-300'>
                        Select Subscription Tier *
                      </Label>
                      <select
                        id='targetPlan'
                        value={targetPlan}
                        onChange={(e) => setTargetPlan(e.target.value as any)}
                        className='flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-500/50'
                      >
                        <option value='FREE'>FREE</option>
                        <option value='ESSENTIAL'>ESSENTIAL</option>
                        <option value='PRO'>PRO</option>
                        <option value='ELITE'>ELITE</option>
                      </select>
                    </motion.div>
                  )}

                  {targetGroup === 'USER' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className='space-y-2 overflow-hidden'
                    >
                      <Label htmlFor='targetEmail' className='text-sm font-semibold text-zinc-300'>
                        Target User Email Address *
                      </Label>
                      <Input
                        id='targetEmail'
                        type='email'
                        placeholder='user@example.com'
                        value={targetEmail}
                        onChange={(e) => setTargetEmail(e.target.value)}
                        className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-violet-500/50'
                        required
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Category & Title */}
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                  <div className='space-y-2 md:col-span-1'>
                    <Label htmlFor='category' className='text-sm font-semibold text-zinc-300'>
                      Category Tag *
                    </Label>
                    <select
                      id='category'
                      value={category}
                      onChange={(e) => setCategory(e.target.value as Category)}
                      className='flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-violet-500/50'
                    >
                      <option value='SYSTEM'>System Announcement</option>
                      <option value='ALERT'>Important Alert</option>
                      <option value='STREAK'>Streak Reward</option>
                      <option value='WORKOUT'>Workout Update</option>
                      <option value='DIET'>Dietary Recommendation</option>
                      <option value='BILLING'>Billing Notification</option>
                      <option value='PROMOTION'>Promotional Discount</option>
                    </select>
                  </div>
                  <div className='space-y-2 md:col-span-2'>
                    <Label htmlFor='title' className='text-sm font-semibold text-zinc-300'>
                      Notification Title *
                    </Label>
                    <Input
                      id='title'
                      placeholder='e.g. Schedule Maintenance Notice'
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-violet-500/50'
                      required
                    />
                  </div>
                </div>

                {/* Message Body */}
                <div className='space-y-2'>
                  <Label htmlFor='body' className='text-sm font-semibold text-zinc-300'>
                    Message Body *
                  </Label>
                  <Textarea
                    id='body'
                    placeholder='Provide detailed description or updates for the user...'
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-violet-500/50 min-h-[120px]'
                    required
                  />
                </div>

                {/* Custom Action Builder */}
                <div className='border border-zinc-800/80 bg-zinc-900/10 p-4 rounded-xl space-y-4'>
                  <div>
                    <Label className='text-sm font-semibold text-zinc-300 block'>
                      Interactive Buttons (Optional)
                    </Label>
                    <span className='text-[11px] text-zinc-500'>
                      Provide customized clickable action triggers. (Max 2)
                    </span>
                  </div>

                  {/* List of active buttons */}
                  {actions.length > 0 && (
                    <div className='flex flex-wrap gap-2'>
                      {actions.map((act, index) => (
                        <div
                          key={index}
                          className='flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs font-semibold'
                        >
                          <span className={act.primary ? 'text-violet-400' : 'text-zinc-400'}>
                            {act.label} ({act.url})
                          </span>
                          <button
                            type='button'
                            aria-label={`Remove action: ${act.label}`}
                            onClick={() => handleRemoveAction(index)}
                            className='text-red-400 hover:text-red-300'
                          >
                            <IconTrash className='h-3.5 w-3.5' />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add action row */}
                  {actions.length < 2 && (
                    <div className='grid grid-cols-1 md:grid-cols-12 gap-3 items-end'>
                      <div className='space-y-1.5 md:col-span-4'>
                        <Label htmlFor='btn-label' className='text-xs text-zinc-400'>
                          Button Label
                        </Label>
                        <Input
                          id='btn-label'
                          placeholder='e.g. Upgrade Now'
                          value={actionLabel}
                          onChange={(e) => setActionLabel(e.target.value)}
                          className='bg-zinc-900 border-zinc-800 text-xs h-8 text-zinc-100 focus:border-violet-500/50'
                        />
                      </div>
                      <div className='space-y-1.5 md:col-span-5'>
                        <Label htmlFor='btn-url' className='text-xs text-zinc-400'>
                          Redirect Link
                        </Label>
                        <Input
                          id='btn-url'
                          placeholder='e.g. /dashboard/billing'
                          value={actionUrl}
                          onChange={(e) => setActionUrl(e.target.value)}
                          className='bg-zinc-900 border-zinc-800 text-xs h-8 text-zinc-100 focus:border-violet-500/50'
                        />
                      </div>
                      <div className='flex items-center gap-2 md:col-span-2 pb-2'>
                        <input
                          id='btn-primary'
                          type='checkbox'
                          checked={actionPrimary}
                          onChange={(e) => setActionPrimary(e.target.checked)}
                          className='h-3.5 w-3.5 accent-violet-600 rounded bg-zinc-900 border-zinc-800'
                        />
                        <Label
                          htmlFor='btn-primary'
                          className='text-xs text-zinc-400 cursor-pointer'
                        >
                          Primary
                        </Label>
                      </div>
                      <div className='md:col-span-1'>
                        <Button
                          type='button'
                          onClick={handleAddAction}
                          size='sm'
                          className='w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300'
                        >
                          <IconPlus className='h-3.5 w-3.5' />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Dispatch Button */}
                <Button
                  type='submit'
                  disabled={sending}
                  className='w-full bg-violet-600 hover:bg-violet-500 text-white font-bold h-11 shadow-lg shadow-violet-950/20'
                >
                  {sending ? (
                    <>
                      <IconLoader className='mr-2 h-5 w-5 animate-spin' />
                      Broadcasting Alert...
                    </>
                  ) : (
                    <>
                      <IconSend className='mr-2 h-5 w-5' />
                      Dispatch Broadcast
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Mock Preview & Audit Logs History (2 cols) */}
        <div className='lg:col-span-2 space-y-6'>
          {/* Card Notification Preview */}
          <Card className='bg-zinc-950/60 border-zinc-800/80 shadow-xl overflow-hidden relative'>
            <div className='absolute top-0 right-0 w-24 h-24 bg-radial-gradient from-violet-500/5 to-transparent blur-xl pointer-events-none' />
            <CardHeader className='pb-3 bg-zinc-900/20 border-b border-zinc-800/40'>
              <CardTitle className='text-sm font-bold text-zinc-400 flex items-center gap-1.5'>
                <IconInfoCircle className='h-4.5 w-4.5 text-zinc-500' />
                Live Client Preview
              </CardTitle>
            </CardHeader>
            <CardContent className='p-5'>
              <div className='border border-zinc-800/80 bg-zinc-900/40 p-4.5 rounded-2xl relative shadow-inner'>
                {/* Header */}
                <div className='flex items-center gap-2 mb-2'>
                  <div
                    className={`text-sm px-2 py-0.5 rounded-full font-semibold border ${
                      CATEGORY_STYLES[category]?.bg || 'bg-zinc-800'
                    } ${
                      CATEGORY_STYLES[category]?.text || 'text-zinc-300'
                    } border-zinc-800/40 flex items-center gap-1`}
                  >
                    {(() => {
                      const CatIcon = CATEGORY_STYLES[category]?.Icon;
                      return CatIcon ? <CatIcon size={12} className='inline mr-1' /> : null;
                    })()}
                    <span className='text-[10px] tracking-wider uppercase font-extrabold'>
                      {category}
                    </span>
                  </div>
                  <span className='text-[10px] text-zinc-500 ml-auto'>Just now</span>
                </div>

                {/* Title */}
                <h4 className='text-sm font-bold text-zinc-100 line-clamp-1 leading-snug'>
                  {title || 'Alert Title Appears Here'}
                </h4>

                {/* Message */}
                <p className='text-xs text-zinc-400 mt-1 max-w-md break-words whitespace-pre-wrap leading-relaxed'>
                  {body ||
                    'Write message body in the dispatch form on the left to preview content layout details...'}
                </p>

                {/* Custom Action Buttons Preview */}
                {actions.length > 0 && (
                  <div className='flex gap-2 mt-4 pt-3 border-t border-zinc-800/50'>
                    {actions.map((act, index) => (
                      <Button
                        key={index}
                        size='sm'
                        className={`h-8 text-xs font-semibold rounded-lg px-3 ${
                          act.primary
                            ? 'bg-violet-600 hover:bg-violet-500 text-white border-0'
                            : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/30'
                        }`}
                      >
                        {act.label}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Broadcast Audit History */}
          <Card className='bg-zinc-950/40 border-zinc-800 shadow-xl'>
            <CardHeader className='pb-3 border-b border-zinc-900'>
              <CardTitle className='text-sm font-bold text-zinc-200 flex items-center gap-2'>
                <IconHistory className='h-4.5 w-4.5 text-zinc-500' />
                Dispatch History
              </CardTitle>
              <CardDescription className='text-xs text-zinc-500'>
                Recent notifications broadcasted via admin account
              </CardDescription>
            </CardHeader>
            <CardContent className='p-0'>
              {historyLoading ? (
                <div className='flex items-center justify-center py-12'>
                  <IconLoader className='h-6 w-6 animate-spin text-violet-500' />
                </div>
              ) : history.length === 0 ? (
                <div className='text-center py-12 text-xs text-zinc-500'>
                  No broadcast records found.
                </div>
              ) : (
                <div className='divide-y divide-zinc-900 max-h-[350px] overflow-y-auto'>
                  {history.map((log) => (
                    <div
                      key={log.id}
                      className='p-4 space-y-2 hover:bg-zinc-900/10 transition-colors'
                    >
                      <div className='flex items-start justify-between gap-2'>
                        <div className='space-y-0.5'>
                          <h5 className='text-xs font-semibold text-zinc-200 line-clamp-1'>
                            {log.details.title}
                          </h5>
                          <div className='flex items-center gap-2 flex-wrap'>
                            <span className='text-[9px] px-1 rounded-sm bg-zinc-800 text-zinc-400 font-extrabold border border-zinc-700/25'>
                              {log.details.category}
                            </span>
                            <span className='text-[10px] text-zinc-500 font-medium'>
                              Target:{' '}
                              <span className='text-zinc-400 font-semibold'>
                                {log.details.targetGroup}
                              </span>
                              {log.details.targetPlan && ` (${log.details.targetPlan})`}
                              {log.details.targetEmail && ` (${log.details.targetEmail})`}
                            </span>
                          </div>
                        </div>
                        <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] px-1.5 shrink-0'>
                          {log.details.recipientCount || 0} user(s)
                        </Badge>
                      </div>

                      <div className='flex justify-between items-center text-[10px] text-zinc-500'>
                        <span>by {log.adminEmail}</span>
                        <span>
                          {new Date(log.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
