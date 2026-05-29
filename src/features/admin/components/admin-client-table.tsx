'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';

interface Client {
  id: string;
  name: string;
  email: string;
  plan: string;
  role: string;
  goal: string | null;
  onboardingComplete: boolean;
  createdAt: string;
}

const PLAN_COLORS: Record<string, string> = {
  FREE: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  ESSENTIAL: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  PRO: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  ELITE: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
};

export function AdminClientTable({ clients }: { clients: Client[] }) {
  return (
    <Card>
      <CardHeader className='pb-3'>
        <CardTitle className='flex items-center justify-between text-sm font-semibold'>
          <span className='flex items-center gap-1.5'>
            <CustomIcons.People size={16} /> Recent Clients
          </span>
          <div className='flex items-center gap-2'>
            <Badge variant='secondary'>{clients.length}</Badge>
            <Button asChild variant='ghost' size='sm' className='text-xs'>
              <Link href='/dashboard/admin/clients'>View all →</Link>
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='space-y-2 max-h-80 overflow-y-auto pr-1'>
          {clients.map((client) => (
            <Link
              key={client.id}
              href={`/dashboard/admin/users/${client.id}`}
              className='flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2.5 hover:bg-muted/40 transition-colors group'
            >
              <div className='flex items-center gap-3'>
                <div className='flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-xs font-bold text-white'>
                  {(client.name || client.email).charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className='text-sm font-medium leading-none group-hover:underline'>
                    {client.name || 'No name'}
                  </p>
                  <p className='text-xs text-muted-foreground mt-0.5'>{client.email}</p>
                  {client.goal && (
                    <p className='text-[10px] text-muted-foreground/70'>
                      {client.goal.replace('_', ' ')}
                    </p>
                  )}
                </div>
              </div>
              <div className='flex flex-col items-end gap-1'>
                <Badge className={PLAN_COLORS[client.plan] ?? ''}>{client.plan}</Badge>
                {client.onboardingComplete ? (
                  <span className='text-[10px] text-green-600 flex items-center gap-1'>
                    <CustomIcons.Status.Active size={6} className='animate-none' /> Onboarded
                  </span>
                ) : (
                  <span className='text-[10px] text-muted-foreground flex items-center gap-1'>
                    <CustomIcons.Status.Pending size={6} /> Onboarding
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
