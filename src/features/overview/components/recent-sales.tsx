'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserCheck, Clock, ShieldCheck, Dumbbell, Handshake, User } from 'lucide-react';

interface Sale {
  name: string;
  email: string;
  avatar: string;
  fallback: string;
  amount: string;
  role?: string;
  plan?: string;
  createdAt?: string;
}

function getRoleBadge(role?: string) {
  switch (role) {
    case 'ADMIN':
      return {
        icon: ShieldCheck,
        color: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      };
    case 'COACH':
      return {
        icon: Dumbbell,
        color: 'bg-teal-500/10 text-teal-400 border-teal-500/20'
      };
    case 'PARTNER':
      return {
        icon: Handshake,
        color: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
      };
    default:
      return {
        icon: User,
        color: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      };
  }
}

function timeAgo(dateStr?: string): string {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function RecentSales({
  initialSales,
  totalSales
}: {
  initialSales?: Sale[];
  totalSales?: number;
}) {
  const count = totalSales !== undefined ? totalSales : 0;

  return (
    <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm overflow-hidden h-full flex flex-col justify-between'>
      {/* Header */}
      <div className='px-5 pt-5 pb-3 flex items-start justify-between gap-4 border-b border-border/10'>
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60'>
            All Registered Users
          </p>
          <h3 className='text-base font-bold text-foreground mt-0.5'>Recent Signups</h3>
        </div>
        <div className='flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-primary/5 text-primary border border-primary/10'>
          <UserCheck size={11} />
          <span>{count} Total</span>
        </div>
      </div>

      {/* Sales list */}
      <div className='p-5 flex-1 overflow-y-auto space-y-3 max-h-[310px]'>
        {initialSales && initialSales.length > 0 ? (
          initialSales.map((sale, index) => {
            const isRevenue = sale.amount.startsWith('+$');
            const badge = getRoleBadge(sale.role);
            const BadgeIcon = badge.icon;

            return (
              <div
                key={index}
                className='flex items-center justify-between gap-3 text-xs group hover:bg-muted/20 rounded-lg px-2 py-1.5 -mx-2 transition-colors'
              >
                <div className='flex items-center gap-3 min-w-0'>
                  <div className='relative'>
                    <Avatar className='h-8 w-8 border border-border/20'>
                      <AvatarImage src={sale.avatar} alt='Avatar' className='object-cover' />
                      <AvatarFallback className='bg-primary/5 text-primary font-bold text-[10px]'>
                        {sale.fallback}
                      </AvatarFallback>
                    </Avatar>
                    {/* Role indicator dot */}
                    <div
                      className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border border-card flex items-center justify-center ${
                        sale.role === 'ADMIN'
                          ? 'bg-amber-400'
                          : sale.role === 'COACH'
                            ? 'bg-teal-400'
                            : sale.role === 'PARTNER'
                              ? 'bg-purple-400'
                              : 'bg-blue-400'
                      }`}
                    />
                  </div>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5'>
                      <p className='font-semibold text-foreground truncate'>{sale.name}</p>
                    </div>
                    <div className='flex items-center gap-1.5 mt-0.5'>
                      <p className='text-muted-foreground/75 truncate text-[10px]'>{sale.email}</p>
                      {sale.createdAt && (
                        <span
                          suppressHydrationWarning
                          className='text-[9px] text-muted-foreground/50 flex items-center gap-0.5 shrink-0'
                        >
                          <Clock size={8} />
                          {timeAgo(sale.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div
                  className={`font-bold tabular-nums shrink-0 px-2 py-0.5 rounded-full text-[10px] border ${
                    isRevenue
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : badge.color
                  }`}
                >
                  <span className='flex items-center gap-1'>
                    {!isRevenue && <BadgeIcon size={10} />}
                    {sale.amount}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className='h-full flex flex-col items-center justify-center text-center p-6 text-muted-foreground'>
            <p className='text-sm font-semibold'>No users yet</p>
            <p className='text-xs text-muted-foreground/60 mt-0.5'>
              New registered users from all roles will appear here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
