'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CustomIcons } from '@/components/custom-icons';
import Link from 'next/link';

interface PlanItem {
  id: string;
  type?: 'meal' | 'training';
  userId: string;
  userName: string;
  userEmail: string;
  weekNumber: number;
  totalKcal: number | null;
  status: string;
  safetyWarnings: string[];
  safetyBlockers: string[];
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING_REVIEW: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  FLAGGED: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  UNDER_REVIEW: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  APPROVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
};

const STATUS_LABEL: Record<string, string> = {
  PENDING_REVIEW: 'Pending',
  FLAGGED: 'Flagged',
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved'
};

export function AdminReviewQueue({ plans }: { plans: PlanItem[] }) {
  return (
    <Card>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center justify-between text-sm font-semibold'>
          <span className='flex items-center gap-1.5'>
            <CustomIcons.Clipboard size={16} /> Plan Review Queue
          </span>
          <div className='flex items-center gap-2'>
            <Badge variant='secondary'>{plans.length}</Badge>
            <Link
              href='/dashboard/admin/reviews'
              className='text-[11px] text-muted-foreground hover:text-foreground transition-colors'
            >
              View all →
            </Link>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {plans.length === 0 ? (
          <div className='flex h-32 items-center justify-center gap-1.5'>
            <p className='text-sm text-muted-foreground flex items-center gap-1.5'>
              All plans reviewed <CustomIcons.SuccessBurst size={14} animated={false} />
            </p>
          </div>
        ) : (
          <div className='space-y-2 max-h-80 overflow-y-auto pr-1'>
            {plans.slice(0, 20).map((plan) => (
              <div key={plan.id} className='rounded-lg border bg-muted/20 p-3 space-y-2'>
                <div className='flex items-center justify-between'>
                  <div>
                    <div className='flex items-center gap-1.5'>
                      <p className='text-sm font-semibold'>{plan.userName}</p>
                      {plan.type && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                            plan.type === 'training'
                              ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                              : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                          }`}
                        >
                          {plan.type === 'training' ? '🏋️ Training' : '🥗 Meal'}
                        </span>
                      )}
                    </div>
                    <p className='text-xs text-muted-foreground'>{plan.userEmail}</p>
                  </div>
                  <Badge className={STATUS_COLORS[plan.status] ?? 'bg-muted text-muted-foreground'}>
                    {STATUS_LABEL[plan.status] ?? plan.status.replace('_', ' ')}
                  </Badge>
                </div>
                <div className='flex gap-3 text-xs text-muted-foreground'>
                  {plan.type === 'training' ? (
                    <span>{plan.weekNumber}-week program</span>
                  ) : (
                    <span>Week {plan.weekNumber}</span>
                  )}
                  {plan.totalKcal && <span>{plan.totalKcal} kcal</span>}
                  <span>{new Date(plan.createdAt).toLocaleDateString()}</span>
                </div>
                {plan.safetyBlockers.length > 0 && (
                  <div className='rounded-lg bg-red-50 p-2 dark:bg-red-950/20'>
                    {plan.safetyBlockers.map((w, i) => (
                      <p
                        key={i}
                        className='text-xs text-red-700 dark:text-red-300 flex items-center gap-1.5'
                      >
                        <CustomIcons.Status.Error size={6} className='shrink-0' /> {w}
                      </p>
                    ))}
                  </div>
                )}
                {plan.safetyWarnings.length > 0 && (
                  <div className='rounded-lg bg-amber-50 p-2 dark:bg-amber-950/20'>
                    {plan.safetyWarnings.slice(0, 2).map((w, i) => (
                      <p
                        key={i}
                        className='text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1.5'
                      >
                        <CustomIcons.Status.Orange size={6} className='shrink-0' /> {w}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
