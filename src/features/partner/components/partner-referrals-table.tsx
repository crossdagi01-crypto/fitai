'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';
import type { ReferralListItem } from '../api/types';

interface Props {
  referrals: ReferralListItem[];
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  ACTIVE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  CHURNED: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
};

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  ESSENTIAL: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  PRO: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  ELITE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
};

const STATUS_OPTIONS = ['ALL', 'ACTIVE', 'PENDING', 'CHURNED'];

export function PartnerReferralsTable({ referrals }: Props) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = referrals.filter((r) => {
    const matchSearch =
      r.userName.toLowerCase().includes(search.toLowerCase()) ||
      r.userEmail.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const downloadCsv = () => {
    const rows = [
      [
        'Client',
        'Email',
        'Plan',
        'Status',
        'LTV (USD)',
        'Engagement Score',
        'Total Commission',
        'Paid Commission',
        'Joined',
        'Referred At'
      ],
      ...filtered.map((r) => [
        r.userName,
        r.userEmail,
        r.userPlan,
        r.status,
        `$${r.ltv.toFixed(2)}`,
        r.engagementScore.toString(),
        `$${r.totalCommission.toFixed(2)}`,
        `$${r.paidCommission.toFixed(2)}`,
        new Date(r.userJoinedAt).toLocaleDateString(),
        new Date(r.createdAt).toLocaleDateString()
      ])
    ];
    const csv = rows.map((row) => row.join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'referrals.csv';
    a.click();
  };

  return (
    <div className='space-y-4'>
      {/* Controls */}
      <div className='flex flex-wrap items-center gap-3'>
        <div className='relative flex-1 min-w-[200px] max-w-sm'>
          <Icons.search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
          <Input
            placeholder='Search clients...'
            className='pl-9 h-10 rounded-xl bg-card/45 border-border/80 focus:border-[#4F8EF7]/50 backdrop-blur-xs'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className='flex gap-1.5 bg-muted/30 p-1 rounded-xl border backdrop-blur-xs'>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === s
                  ? 'bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <Button
          variant='outline'
          size='sm'
          className='rounded-xl gap-1.5 ml-auto border-border/80 hover:bg-muted/50'
          onClick={downloadCsv}
        >
          Export CSV
        </Button>
      </div>

      <div className='text-xs text-muted-foreground'>
        Showing {filtered.length} of {referrals.length} referrals
      </div>

      <Card className='overflow-hidden bg-card/30 backdrop-blur-md border border-border/60 shadow-xl'>
        <CardHeader className='pb-3 border-b border-border/40'>
          <CardTitle className='flex items-center justify-between text-sm font-semibold'>
            <span className='flex items-center gap-2'>
              <CustomIcons.People size={16} /> Referred Clients
            </span>
            <Badge variant='secondary' className='bg-muted/65'>
              {filtered.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-0'>
          <div className='divide-y divide-border/30'>
            {filtered.length === 0 ? (
              <div className='flex h-32 items-center justify-center text-sm text-muted-foreground'>
                No referrals match your filter
              </div>
            ) : (
              filtered.map((ref) => (
                <div
                  key={ref.id}
                  className='flex flex-col sm:flex-row sm:items-center justify-between px-4 py-4 hover:bg-muted/20 transition-colors gap-3'
                >
                  <div className='flex items-center gap-3 min-w-0'>
                    <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4F8EF7]/20 to-[#7B5EA7]/20 text-sm font-bold border border-border/30'>
                      {ref.userName.charAt(0).toUpperCase()}
                    </div>
                    <div className='min-w-0'>
                      <div className='flex items-center gap-2'>
                        <Link
                          href={`/dashboard/partner/referrals/${ref.id}`}
                          className='text-sm font-semibold hover:text-[#4F8EF7] transition-colors truncate'
                        >
                          {ref.userName}
                        </Link>
                        <Badge
                          className={`text-[10px] scale-90 ${PLAN_COLORS[ref.userPlan] ?? ''}`}
                        >
                          {ref.userPlan}
                        </Badge>
                      </div>
                      <p className='text-xs text-muted-foreground truncate'>{ref.userEmail}</p>
                      <p className='text-[10px] text-muted-foreground/60 mt-0.5'>
                        Referred {new Date(ref.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className='flex items-center justify-between sm:justify-end gap-6 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-border/20'>
                    <div className='flex flex-col sm:items-end gap-1.5'>
                      <div className='flex items-center gap-1.5'>
                        <Badge
                          className={`${STATUS_COLORS[ref.status] ?? ''} text-[10px] px-2 py-0.5`}
                        >
                          {ref.status}
                        </Badge>
                        <div
                          className='flex items-center gap-1'
                          title={`Engagement Score: ${ref.engagementScore}/100`}
                        >
                          <Icons.activity className='w-3.5 h-3.5 text-blue-500' />
                          <span className='text-xs font-semibold'>{ref.engagementScore}</span>
                        </div>
                      </div>
                      <div className='text-left sm:text-right text-[11px] text-muted-foreground'>
                        LTV:{' '}
                        <span className='font-bold text-foreground'>${ref.ltv.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className='flex items-center gap-4'>
                      <div className='text-right'>
                        <p className='text-xs font-bold text-green-600 dark:text-green-400'>
                          ${ref.totalCommission.toFixed(2)} earned
                        </p>
                        {ref.paidCommission > 0 && (
                          <p className='text-[10px] text-muted-foreground'>
                            ${ref.paidCommission.toFixed(2)} paid
                          </p>
                        )}
                      </div>

                      <Link href={`/dashboard/partner/referrals/${ref.id}`}>
                        <Button
                          variant='ghost'
                          size='icon'
                          className='h-8 w-8 rounded-lg hover:bg-muted/40 text-muted-foreground hover:text-foreground'
                        >
                          <Icons.arrowRight className='h-4 w-4' />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
