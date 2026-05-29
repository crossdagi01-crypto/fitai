import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { UserCheck } from 'lucide-react';

interface Sale {
  name: string;
  email: string;
  avatar: string;
  fallback: string;
  amount: string;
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
            Subscription Logs
          </p>
          <h3 className='text-base font-bold text-foreground mt-0.5'>Recent Sales</h3>
        </div>
        <div className='flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-primary/5 text-primary border border-primary/10'>
          <UserCheck size={11} />
          <span>{count} Total</span>
        </div>
      </div>

      {/* Sales list */}
      <div className='p-5 flex-1 overflow-y-auto space-y-4 max-h-[310px]'>
        {initialSales && initialSales.length > 0 ? (
          initialSales.map((sale, index) => {
            const isZero = sale.amount === '+$0.00';
            return (
              <div key={index} className='flex items-center justify-between gap-3 text-xs'>
                <div className='flex items-center gap-3 min-w-0'>
                  <Avatar className='h-8 w-8 border border-border/20'>
                    <AvatarImage src={sale.avatar} alt='Avatar' className='object-cover' />
                    <AvatarFallback className='bg-primary/5 text-primary font-bold text-[10px]'>
                      {sale.fallback}
                    </AvatarFallback>
                  </Avatar>
                  <div className='min-w-0'>
                    <p className='font-semibold text-foreground truncate'>{sale.name}</p>
                    <p className='text-muted-foreground/75 truncate mt-0.5'>{sale.email}</p>
                  </div>
                </div>
                <div
                  className={`font-bold tabular-nums shrink-0 px-2 py-0.5 rounded-full ${isZero ? 'bg-muted text-muted-foreground' : 'bg-emerald-500/10 text-emerald-400'}`}
                >
                  {sale.amount}
                </div>
              </div>
            );
          })
        ) : (
          <div className='h-full flex flex-col items-center justify-center text-center p-6 text-muted-foreground'>
            <p className='text-sm font-semibold'>No recent signups</p>
            <p className='text-xs text-muted-foreground/60 mt-0.5'>
              All new active client profiles show up here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
