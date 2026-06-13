import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Metadata } from 'next';
import { CustomIcons } from '@/components/custom-icons';

export const metadata: Metadata = {
  title: 'Commissions — Partner Hub | FitLife AI',
  description: 'Monthly commission history and earnings breakdown'
};

export default async function PartnerCommissionsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const partner = await prisma.partner.findUnique({
    where: { userId: session.user.id },
    include: {
      commissions: {
        orderBy: { createdAt: 'desc' },
        include: {
          referral: {
            include: { user: { select: { name: true, email: true } } }
          }
        }
      }
    }
  });

  const isPartner = partner || session.user.role === 'PARTNER' || session.user.role === 'ADMIN';
  if (!isPartner) {
    redirect('/dashboard/overview');
  }

  if (!partner) redirect('/dashboard/partner');

  const pending = partner.commissions.filter((c) => c.status === 'PENDING');
  const paid = partner.commissions.filter((c) => c.status === 'PAID');
  const totalPending = pending.reduce((s, c) => s + c.amount, 0);
  const totalPaid = paid.reduce((s, c) => s + c.amount, 0);

  const STATUS_COLORS: Record<string, string> = {
    PENDING: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    PAID: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
  };

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div>
          <h1 className='text-2xl font-bold'>Commissions</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Your full earnings history, month by month
          </p>
        </div>

        {/* Summary stats */}
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
          {[
            {
              label: 'Total Earned',
              value: `$${partner.totalEarned.toFixed(2)}`,
              iconKey: 'Finance' as const
            },
            {
              label: 'Pending Payout',
              value: `$${totalPending.toFixed(2)}`,
              iconKey: 'Pending' as const
            },
            {
              label: 'Total Paid Out',
              value: `$${totalPaid.toFixed(2)}`,
              iconKey: 'SuccessBurst' as const
            },
            {
              label: 'Commission Rate',
              value: `${(partner.commissionRate * 100).toFixed(0)}%`,
              iconKey: 'Growth' as const
            }
          ].map((s) => {
            const IconComp = CustomIcons[s.iconKey];
            return (
              <div key={s.label} className='rounded-xl border bg-card p-4'>
                <div className='text-[#4F8EF7] mb-1.5'>
                  <IconComp size={20} animated={false} />
                </div>
                <div className='text-xl font-bold'>{s.value}</div>
                <div className='text-xs text-muted-foreground mt-0.5'>{s.label}</div>
              </div>
            );
          })}
        </div>

        {/* Commission list */}
        <Card>
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center justify-between text-sm font-semibold'>
              <span className='flex items-center gap-1.5'>
                <CustomIcons.Finance size={16} /> Commission History
              </span>
              <Badge variant='secondary'>{partner.commissions.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className='p-0'>
            {partner.commissions.length === 0 ? (
              <div className='flex h-32 items-center justify-center text-sm text-muted-foreground'>
                No commissions yet — share your referral link to start earning
              </div>
            ) : (
              <div className='divide-y'>
                {partner.commissions.map((c) => (
                  <div
                    key={c.id}
                    className='flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors'
                  >
                    <div>
                      <p className='text-sm font-semibold'>{c.month}</p>
                      <p className='text-xs text-muted-foreground'>
                        From: {c.referral.user.name ?? c.referral.user.email}
                      </p>
                      {c.status === 'PAID' && c.paidAt && (
                        <p className='text-[10px] text-muted-foreground/70'>
                          Paid {new Date(c.paidAt).toLocaleDateString()}
                          {c.stripePayoutId && ` · Ref: ${c.stripePayoutId.slice(0, 12)}...`}
                        </p>
                      )}
                    </div>
                    <div className='flex flex-col items-end gap-1'>
                      <p
                        className={`text-lg font-bold ${
                          c.status === 'PAID'
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-foreground'
                        }`}
                      >
                        ${c.amount.toFixed(2)}
                      </p>
                      <Badge className={STATUS_COLORS[c.status] ?? ''}>{c.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
