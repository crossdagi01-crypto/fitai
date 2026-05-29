'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { useState } from 'react';
import { useDebounce } from '@/hooks/use-debounce';
import { toast } from 'sonner';
import type { AdminPartnerListItem, PaginatedResult } from '../api/types';
import { IconSearch, IconCheck } from '@tabler/icons-react';

function TierBadge({ tier }: { tier: string }) {
  const colors: Record<string, string> = {
    PLATINUM: 'bg-cyan-500/20 text-cyan-500',
    GOLD: 'bg-amber-500/20 text-amber-500',
    SILVER: 'bg-slate-400/20 text-slate-400',
    BRONZE: 'bg-orange-700/20 text-orange-700'
  };
  return <Badge className={colors[tier] ?? 'bg-muted'}>{tier}</Badge>;
}

export function AdminPartnerManagement() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading, refetch } = useQuery<PaginatedResult<AdminPartnerListItem>>({
    queryKey: ['admin-partners', page, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '25',
        ...(debouncedSearch ? { search: debouncedSearch } : {})
      });
      const res = await fetch(`/api/admin/partners?${params}`);
      if (!res.ok) throw new Error('Failed to fetch partners');
      return res.json();
    }
  });

  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

  const handleApprovePayout = async (partner: AdminPartnerListItem) => {
    if (partner.pendingAmount === 0) {
      toast.info('No pending commissions for this partner');
      return;
    }

    setApprovingId(partner.id);
    try {
      const res = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve_payout',
          partnerId: partner.id,
          month: currentMonth
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      toast.success(`Payout of $${partner.pendingAmount.toFixed(2)} approved for ${partner.name}`);
      void refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve payout');
    } finally {
      setApprovingId(null);
    }
  };

  const totalPending = data?.data.reduce((sum, p) => sum + p.pendingAmount, 0) ?? 0;

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold'>Partner Management</h1>
        <p className='text-sm text-muted-foreground mt-1'>
          Full financial overview, payout approval, and partner analytics
        </p>
      </div>

      {/* Summary cards */}
      <div className='grid gap-4 sm:grid-cols-3'>
        <Card className='border-0 bg-muted/40'>
          <CardContent className='p-4'>
            <div className='text-xs text-muted-foreground'>Total Partners</div>
            <div className='text-2xl font-bold mt-1'>{data?.total ?? '—'}</div>
          </CardContent>
        </Card>
        <Card className='border-0 bg-muted/40'>
          <CardContent className='p-4'>
            <div className='text-xs text-muted-foreground'>Total Platform Earned</div>
            <div className='text-2xl font-bold mt-1'>
              ${(data?.data.reduce((sum, p) => sum + p.totalEarned, 0) ?? 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>
        <Card className='border-0 bg-amber-500/10'>
          <CardContent className='p-4'>
            <div className='text-xs text-amber-600'>Pending Payouts</div>
            <div className='text-2xl font-bold text-amber-500 mt-1'>${totalPending.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Search + Table */}
      <Card>
        <CardHeader className='pb-3'>
          <div className='flex items-center gap-3'>
            <div className='relative flex-1'>
              <IconSearch className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder='Search by name, email or referral code…'
                className='pl-9'
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className='p-0'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Partner</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead>Referral Code</TableHead>
                <TableHead className='text-right'>Referrals</TableHead>
                <TableHead className='text-right'>Total Earned</TableHead>
                <TableHead className='text-right'>Pending</TableHead>
                <TableHead className='text-right'>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className='text-center text-muted-foreground py-10'>
                    Loading partners…
                  </TableCell>
                </TableRow>
              ) : data?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className='text-center text-muted-foreground py-10'>
                    No partners found
                  </TableCell>
                </TableRow>
              ) : (
                data?.data.map((partner) => (
                  <TableRow key={partner.id}>
                    <TableCell>
                      <div className='font-medium'>{partner.name}</div>
                      <div className='text-xs text-muted-foreground'>{partner.email}</div>
                    </TableCell>
                    <TableCell>
                      <TierBadge tier={partner.tier} />
                    </TableCell>
                    <TableCell>
                      <code className='text-xs bg-muted px-1.5 py-0.5 rounded'>
                        {partner.referralCode}
                      </code>
                    </TableCell>
                    <TableCell className='text-right font-medium'>
                      {partner.totalReferrals}
                    </TableCell>
                    <TableCell className='text-right font-medium'>
                      ${partner.totalEarned.toFixed(2)}
                    </TableCell>
                    <TableCell className='text-right'>
                      {partner.pendingAmount > 0 ? (
                        <span className='text-amber-500 font-medium'>
                          ${partner.pendingAmount.toFixed(2)}
                        </span>
                      ) : (
                        <span className='text-muted-foreground text-xs'>—</span>
                      )}
                    </TableCell>
                    <TableCell className='text-right'>
                      <Button
                        size='sm'
                        variant={partner.pendingAmount > 0 ? 'default' : 'ghost'}
                        disabled={partner.pendingAmount === 0 || approvingId === partner.id}
                        onClick={() => handleApprovePayout(partner)}
                        className='gap-1'
                      >
                        <IconCheck className='h-3.5 w-3.5' />
                        Approve
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className='flex items-center justify-between px-6 py-3 border-t text-sm'>
              <span className='text-muted-foreground'>
                {data.total} partners · Page {data.page} of {data.totalPages}
              </span>
              <div className='flex gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant='outline'
                  size='sm'
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
