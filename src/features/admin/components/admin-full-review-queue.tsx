'use client';

import { useState, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { CustomIcons } from '@/components/custom-icons';

interface PlanItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userGoal: string | null;
  weekNumber: number;
  totalKcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  status: string;
  safetyWarnings: string[];
  safetyBlockers: string[];
  hasReview: boolean;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING_REVIEW: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  FLAGGED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  UNDER_REVIEW: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
};

const GOAL_THEMES: Record<string, { label: string; dot: React.ComponentType<any> }> = {
  HEALTHY: { label: 'Healthy', dot: CustomIcons.Status.Active },
  MUSCLE_GAIN: { label: 'Muscle Gain', dot: CustomIcons.Status.Info },
  WEIGHT_LOSS: { label: 'Weight Loss', dot: CustomIcons.Status.Orange },
  WEIGHT_GAIN: { label: 'Weight Gain', dot: CustomIcons.Status.Purple }
};

async function updatePlanStatus(planId: string, status: string) {
  const res = await fetch(`/api/admin/plans/${planId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error('Failed to update plan status');
}

export function AdminFullReviewQueue({ plans: initialPlans }: { plans: PlanItem[] }) {
  const [plans, setPlans] = useState(initialPlans);
  const [isPending, startTransition] = useTransition();
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleAction = (planId: string, newStatus: string) => {
    setProcessingId(planId);
    startTransition(async () => {
      try {
        await updatePlanStatus(planId, newStatus);
        setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, status: newStatus } : p)));
        toast.success(
          newStatus === 'APPROVED'
            ? 'Plan approved successfully'
            : newStatus === 'FLAGGED'
              ? 'Plan flagged for review'
              : 'Plan status updated'
        );
      } catch {
        toast.error('Failed to update plan status');
      } finally {
        setProcessingId(null);
      }
    });
  };

  if (plans.length === 0) {
    return (
      <Card>
        <CardContent className='flex h-48 flex-col items-center justify-center gap-3.5'>
          <CustomIcons.SuccessBurst size={48} animated={false} />
          <p className='text-sm text-muted-foreground font-medium'>
            All plans reviewed — inbox is clear!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center justify-between text-sm font-semibold'>
          <span className='flex items-center gap-1.5'>
            <CustomIcons.Clipboard size={16} /> Review Queue
          </span>
          <Badge variant='secondary'>{plans.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className='p-0'>
        <div className='divide-y'>
          {plans.map((plan) => (
            <div key={plan.id} className='p-4 space-y-3'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='flex items-center gap-2'>
                    <p className='text-sm font-semibold'>{plan.userName}</p>
                    <Badge
                      className={STATUS_COLORS[plan.status] ?? 'bg-muted text-muted-foreground'}
                    >
                      {plan.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <p className='text-xs text-muted-foreground'>{plan.userEmail}</p>
                  <div className='flex gap-3 mt-1.5 text-xs text-muted-foreground flex-wrap items-center'>
                    <span>Week {plan.weekNumber}</span>
                    {plan.userGoal &&
                      (() => {
                        const theme = GOAL_THEMES[plan.userGoal];
                        if (!theme) return <span>{plan.userGoal}</span>;
                        const DotComp = theme.dot;
                        return (
                          <span className='flex items-center gap-1 bg-muted/40 px-1.5 py-0.5 rounded-sm border border-border/20'>
                            <DotComp size={6} className='animate-none' /> {theme.label}
                          </span>
                        );
                      })()}
                    {plan.totalKcal && <span>{plan.totalKcal.toLocaleString()} kcal/day</span>}
                    {plan.proteinG && <span>P: {Math.round(plan.proteinG)}g</span>}
                    {plan.carbsG && <span>C: {Math.round(plan.carbsG)}g</span>}
                    {plan.fatG && <span>F: {Math.round(plan.fatG)}g</span>}
                    <span>{new Date(plan.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {plan.safetyBlockers.length > 0 && (
                <div className='rounded-lg bg-red-50 dark:bg-red-950/20 p-2.5 space-y-1.5'>
                  <p className='text-[10px] font-bold text-red-700 dark:text-red-300 uppercase tracking-wide flex items-center gap-1.5'>
                    <CustomIcons.Status.Error size={6} className='shrink-0' /> Safety Blockers
                  </p>
                  {plan.safetyBlockers.map((b, i) => (
                    <p
                      key={i}
                      className='text-xs text-red-700 dark:text-red-300 pl-3 relative before:content-["•"] before:absolute before:left-0 before:text-red-400'
                    >
                      {b}
                    </p>
                  ))}
                </div>
              )}

              {plan.safetyWarnings.length > 0 && (
                <div className='rounded-lg bg-amber-50 dark:bg-amber-950/20 p-2.5 space-y-1.5'>
                  <p className='text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide flex items-center gap-1.5'>
                    <CustomIcons.Status.Orange size={6} className='shrink-0' /> Warnings
                  </p>
                  {plan.safetyWarnings.slice(0, 3).map((w, i) => (
                    <p
                      key={i}
                      className='text-xs text-amber-700 dark:text-amber-300 pl-3 relative before:content-["•"] before:absolute before:left-0 before:text-amber-400'
                    >
                      {w}
                    </p>
                  ))}
                </div>
              )}

              {plan.status !== 'APPROVED' && (
                <div className='flex items-center gap-2'>
                  <Button
                    size='sm'
                    variant='outline'
                    className='h-8 rounded-lg text-xs border-green-300 text-green-700 hover:bg-green-50 dark:border-green-800 dark:text-green-400 dark:hover:bg-green-950/20 gap-1.5'
                    disabled={isPending && processingId === plan.id}
                    onClick={() => handleAction(plan.id, 'APPROVED')}
                  >
                    <CustomIcons.SuccessBurst size={14} animated={false} /> Approve
                  </Button>
                  <Button
                    size='sm'
                    variant='outline'
                    className='h-8 rounded-lg text-xs border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/20 gap-1.5'
                    disabled={isPending && processingId === plan.id}
                    onClick={() => handleAction(plan.id, 'FLAGGED')}
                  >
                    <CustomIcons.Status.Error size={6} className='animate-none' /> Flag
                  </Button>
                  <Button
                    size='sm'
                    variant='outline'
                    className='h-8 rounded-lg text-xs gap-1.5'
                    disabled={isPending && processingId === plan.id}
                    onClick={() => handleAction(plan.id, 'UNDER_REVIEW')}
                  >
                    <CustomIcons.Status.Info size={6} /> Mark Under Review
                  </Button>
                </div>
              )}

              {plan.status === 'APPROVED' && (
                <p className='text-xs text-green-600 dark:text-green-400 font-medium flex items-center gap-1.5'>
                  <CustomIcons.SuccessBurst size={14} animated={false} /> Approved{' '}
                  {plan.hasReview ? '· Coach review delivered' : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
