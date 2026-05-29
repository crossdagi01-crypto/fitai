'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { AdminAuditLogItem, PaginatedResult } from '../api/types';
import { ADMIN_ACTIONS } from '../api/types';
import { useDebounce } from '@/hooks/use-debounce';

const ACTION_COLORS: Record<string, string> = {
  VIEW_CREDENTIALS: 'bg-red-500/20 text-red-500',
  IMPERSONATE_USER: 'bg-orange-500/20 text-orange-500',
  REVOKE_IMPERSONATION: 'bg-blue-500/20 text-blue-500',
  CHANGE_AI_PROVIDER: 'bg-purple-500/20 text-purple-500',
  APPROVE_PAYOUT: 'bg-green-500/20 text-green-500',
  FORCE_RESET_PASSWORD: 'bg-amber-500/20 text-amber-500',
  BULK_REGEN_PLANS: 'bg-cyan-500/20 text-cyan-500'
};

export function AdminAuditLogViewer() {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('all');
  const [targetTypeFilter, setTargetTypeFilter] = useState('all');
  const [timeframe, setTimeframe] = useState('all');

  const { data, isLoading } = useQuery<PaginatedResult<AdminAuditLogItem>>({
    queryKey: ['admin-audit-logs', page, actionFilter, targetTypeFilter, timeframe],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '50',
        ...(actionFilter !== 'all' ? { action: actionFilter } : {}),
        ...(targetTypeFilter !== 'all' ? { targetType: targetTypeFilter } : {}),
        ...(timeframe !== 'all' ? { timeframe } : {})
      });
      const res = await fetch(`/api/admin/audit-logs?${params}`);
      if (!res.ok) throw new Error('Failed to fetch audit logs');
      return res.json();
    }
  });

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold'>Audit Log</h1>
        <p className='text-sm text-muted-foreground mt-1'>
          Immutable trail of every admin action. {data?.total ?? 0} total entries.
        </p>
      </div>

      {/* Filters */}
      <div className='flex gap-3 flex-wrap'>
        <Select
          value={actionFilter}
          onValueChange={(v) => {
            setActionFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className='w-52'>
            <SelectValue placeholder='Filter by action' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All actions</SelectItem>
            {Object.values(ADMIN_ACTIONS).map((action) => (
              <SelectItem key={action} value={action}>
                {action}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={targetTypeFilter}
          onValueChange={(v) => {
            setTargetTypeFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className='w-40'>
            <SelectValue placeholder='Target type' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All targets</SelectItem>
            <SelectItem value='User'>User</SelectItem>
            <SelectItem value='Partner'>Partner</SelectItem>
            <SelectItem value='MealPlan'>MealPlan</SelectItem>
            <SelectItem value='AiProviderConfig'>AI Provider</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={timeframe}
          onValueChange={(v) => {
            setTimeframe(v);
            setPage(1);
          }}
        >
          <SelectTrigger className='w-44'>
            <SelectValue placeholder='Select timeframe' />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All Time</SelectItem>
            <SelectItem value='1min'>Last 1 Minute</SelectItem>
            <SelectItem value='15min'>Last 15 Minutes</SelectItem>
            <SelectItem value='30min'>Last 30 Minutes</SelectItem>
            <SelectItem value='45min'>Last 45 Minutes</SelectItem>
            <SelectItem value='1hr'>Last 1 Hour</SelectItem>
            <SelectItem value='24hr'>Last 24 Hours</SelectItem>
            <SelectItem value='7d'>Last 7 Days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className='p-0'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-40'>Time</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className='text-center text-muted-foreground py-10'>
                    Loading audit log…
                  </TableCell>
                </TableRow>
              ) : data?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className='text-center text-muted-foreground py-10'>
                    No audit log entries
                  </TableCell>
                </TableRow>
              ) : (
                data?.data.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className='text-xs text-muted-foreground whitespace-nowrap'>
                      {new Date(log.createdAt).toLocaleString()}
                      {log.ipAddress && (
                        <div className='text-[10px] opacity-60'>{log.ipAddress}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className='font-medium text-sm'>{log.adminName}</div>
                      <div className='text-xs text-muted-foreground'>{log.adminEmail}</div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={ACTION_COLORS[log.action] ?? 'bg-muted text-muted-foreground'}
                      >
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className='text-sm'>
                      {log.targetType && (
                        <div className='text-xs'>
                          <span className='text-muted-foreground'>{log.targetType}</span>
                          {log.targetId && (
                            <code className='ml-1 text-[10px] bg-muted px-1 rounded'>
                              {log.targetId.slice(0, 8)}…
                            </code>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {log.details && (
                        <details className='text-xs'>
                          <summary className='cursor-pointer text-muted-foreground hover:text-foreground'>
                            View details
                          </summary>
                          <pre className='mt-1 p-2 bg-muted rounded text-[10px] overflow-auto max-w-60'>
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </details>
                      )}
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
                {data.total} entries · Page {data.page} of {data.totalPages}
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
