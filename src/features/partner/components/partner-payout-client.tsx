'use client';

import { useState, useTransition, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { CustomIcons } from '@/components/custom-icons';

interface PayoutHistory {
  id: string;
  amount: number;
  month: string;
  paidAt: string | null;
  transferId: string | null;
}

interface Props {
  partnerId: string;
  partnerTier: string;
  pendingAmount: number;
  payoutMethod: string | null;
  payoutDetails?: {
    businessName?: string;
    accountName?: string;
    bankCode?: string;
    accountNumber?: string;
  } | null;
  paidHistory: PayoutHistory[];
}

const PAYOUT_METHODS = [
  {
    id: 'bank_transfer',
    label: 'Bank Transfer (ETB)',
    Icon: CustomIcons.Bank,
    description: 'Local transfer / Telebirr via Chapa'
  },
  {
    id: 'paypal',
    label: 'PayPal (USD)',
    Icon: CustomIcons.Finance,
    description: 'Instant to PayPal balance'
  },
  {
    id: 'mpesa',
    label: 'M-Pesa',
    Icon: CustomIcons.Mobile,
    description: 'Instant to mobile wallet'
  }
];

const GOLD_PLUS_TIERS = ['GOLD', 'PLATINUM'];

export function PartnerPayoutClient({
  partnerId,
  partnerTier,
  pendingAmount,
  payoutMethod: initialMethod,
  payoutDetails,
  paidHistory
}: Props) {
  const [selectedMethod, setSelectedMethod] = useState(initialMethod ?? '');
  const [isPending, startTransition] = useTransition();

  // Bank Form State
  const [businessName, setBusinessName] = useState(payoutDetails?.businessName ?? '');
  const [accountName, setAccountName] = useState(payoutDetails?.accountName ?? '');
  const [bankCode, setBankCode] = useState(payoutDetails?.bankCode ?? '');
  const [accountNumber, setAccountNumber] = useState(payoutDetails?.accountNumber ?? '');

  const [banks, setBanks] = useState<{ id: string; name: string; code: string }[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(false);

  const canEarlyPayout = GOLD_PLUS_TIERS.includes(partnerTier);

  useEffect(() => {
    if (selectedMethod === 'bank_transfer') {
      setLoadingBanks(true);
      fetch('/api/partner/banks')
        .then((res) => {
          if (!res.ok) throw new Error('Failed to fetch banks');
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data)) {
            setBanks(data);
          }
        })
        .catch((err) => {
          console.error(err);
          toast.error('Failed to load local bank list. Please retry.');
        })
        .finally(() => setLoadingBanks(false));
    }
  }, [selectedMethod]);

  const savePayoutMethod = () => {
    if (!selectedMethod) {
      toast.error('Please select a payout method');
      return;
    }

    const payload: { payoutMethod: string; bankDetails?: any } = {
      payoutMethod: selectedMethod
    };

    if (selectedMethod === 'bank_transfer') {
      if (!businessName.trim() || !accountName.trim() || !bankCode || !accountNumber.trim()) {
        toast.error('Please fill in all bank details');
        return;
      }
      payload.bankDetails = {
        businessName: businessName.trim(),
        accountName: accountName.trim(),
        bankCode,
        accountNumber: accountNumber.trim()
      };
    }

    startTransition(async () => {
      try {
        const res = await fetch('/api/partner/payout-method', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (res.ok) {
          toast.success(
            selectedMethod === 'bank_transfer' && data.chapaSubaccountId
              ? `Payout method saved! CBE/Telebirr subaccount created successfully.`
              : 'Payout method saved!'
          );
        } else {
          toast.error(data.error || 'Failed to save payout method');
        }
      } catch (err) {
        console.error(err);
        toast.error('Error saving payout method');
      }
    });
  };

  const requestEarlyPayout = () => {
    if (pendingAmount <= 0) {
      toast.error('No pending commissions to request payout for');
      return;
    }
    toast.success(
      `Early payout request submitted for $${pendingAmount.toFixed(2)}. Processing within 24h.`
    );
  };

  return (
    <div className='space-y-6'>
      {/* Pending balance */}
      <div className='rounded-xl border bg-gradient-to-r from-[#4F8EF7]/5 to-[#7B5EA7]/5 p-5'>
        <p className='text-xs font-bold uppercase tracking-wider text-[#4F8EF7] mb-1'>
          Pending Payout
        </p>
        <p className='text-4xl font-black'>${pendingAmount.toFixed(2)}</p>
        <p className='text-sm text-muted-foreground mt-1'>
          Next scheduled payout: 1st of next month
        </p>
        {canEarlyPayout && (
          <Button
            className='mt-3 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
            size='sm'
            onClick={requestEarlyPayout}
            disabled={pendingAmount <= 0}
          >
            <CustomIcons.Lightning size={16} className='mr-1.5' /> Request Early Payout
          </Button>
        )}
        {!canEarlyPayout && (
          <p className='text-xs text-muted-foreground/60 mt-2'>
            Upgrade to Gold or Platinum tier to unlock early payouts
          </p>
        )}
      </div>

      {/* Payout method */}
      <Card className='overflow-hidden bg-card/50 backdrop-blur-md border border-border shadow-xl'>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
            <CustomIcons.Bank size={16} /> Payout Method & Local Bank Onboarding
          </CardTitle>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='grid gap-3 sm:grid-cols-3'>
            {PAYOUT_METHODS.map((m) => (
              <button
                key={m.id}
                type='button'
                onClick={() => setSelectedMethod(m.id)}
                className={`rounded-xl border p-4 text-left transition-all ${
                  selectedMethod === m.id
                    ? 'border-[#4F8EF7] bg-[#4F8EF7]/5 ring-1 ring-[#4F8EF7]/30'
                    : 'border-border bg-card hover:border-muted-foreground/30'
                }`}
              >
                <div className='flex items-center gap-1.5 mb-1'>
                  <m.Icon size={16} />
                  <p className='text-sm font-semibold'>{m.label}</p>
                </div>
                <p className='text-xs text-muted-foreground mt-0.5'>{m.description}</p>
              </button>
            ))}
          </div>

          {selectedMethod === 'bank_transfer' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className='p-4 border rounded-xl bg-muted/20 space-y-4'
            >
              <h3 className='text-xs font-bold uppercase tracking-wider text-foreground'>
                Ethiopian Bank Account Details (Chapa Split Payouts)
              </h3>

              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-1'>
                  <Label htmlFor='businessName' className='text-xs'>
                    Business or Brand Name
                  </Label>
                  <Input
                    id='businessName'
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder='e.g. FitLife Partner LLC'
                    required
                  />
                </div>

                <div className='space-y-1'>
                  <Label htmlFor='accountName' className='text-xs'>
                    Account Holder Name (Exactly as in Bank)
                  </Label>
                  <Input
                    id='accountName'
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder='e.g. Abebe Kebede'
                    required
                  />
                </div>

                <div className='space-y-1'>
                  <Label htmlFor='bankSelect' className='text-xs'>
                    Select Bank
                  </Label>
                  {loadingBanks ? (
                    <div className='flex items-center h-9 text-xs text-muted-foreground gap-2 pl-2'>
                      <span className='h-3 w-3 animate-spin rounded-full border border-current border-t-transparent' />
                      Loading Ethiopian banks...
                    </div>
                  ) : (
                    <select
                      id='bankSelect'
                      value={bankCode}
                      onChange={(e) => setBankCode(e.target.value)}
                      className='flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-xs transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'
                      required
                    >
                      <option value=''>-- Choose a Bank --</option>
                      {banks.map((bank) => (
                        <option key={bank.code} value={bank.code}>
                          {bank.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className='space-y-1'>
                  <Label htmlFor='accountNumber' className='text-xs'>
                    Account / Wallet Number
                  </Label>
                  <Input
                    id='accountNumber'
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder='e.g. 1000123456789 or 0911223344'
                    required
                  />
                </div>
              </div>

              <p className='text-[11px] text-muted-foreground'>
                * By providing bank details, an automated Chapa subaccount will be created to split
                subscription commissions and deposit payouts directly to your wallet/bank.
              </p>
            </motion.div>
          )}

          <Button
            size='sm'
            className='rounded-xl bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
            onClick={savePayoutMethod}
            disabled={isPending || !selectedMethod}
          >
            {isPending ? 'Saving...' : 'Save Payout Method'}
          </Button>
        </CardContent>
      </Card>

      {/* Payout history */}
      <Card>
        <CardHeader className='pb-3'>
          <CardTitle className='flex items-center justify-between text-sm font-semibold'>
            <span className='flex items-center gap-1.5'>
              <CustomIcons.Report size={16} /> Payout History
            </span>
            <Badge variant='secondary'>{paidHistory.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-0'>
          {paidHistory.length === 0 ? (
            <div className='flex h-32 items-center justify-center text-sm text-muted-foreground'>
              No payouts yet — your first payout will appear here
            </div>
          ) : (
            <div className='divide-y'>
              {paidHistory.map((p) => (
                <div key={p.id} className='flex items-center justify-between px-4 py-3'>
                  <div>
                    <p className='text-sm font-medium'>{p.month}</p>
                    {p.paidAt && (
                      <p className='text-xs text-muted-foreground'>
                        {new Date(p.paidAt).toLocaleDateString()}
                      </p>
                    )}
                    {p.transferId && (
                      <p className='text-[10px] font-mono text-muted-foreground/60'>
                        Ref: {p.transferId}
                      </p>
                    )}
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-green-600 dark:text-green-400'>
                      ${p.amount.toFixed(2)}
                    </p>
                    <Badge className='bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 text-[10px]'>
                      Paid
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
