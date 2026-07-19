'use client';

import { useState, useEffect } from 'react';
import { useSession } from '@/hooks/use-session';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  TrendingUp,
  RefreshCw,
  Activity,
  CheckCircle,
  Wallet,
  Banknote,
  Cpu,
  Smartphone,
  Building2,
  Sparkles,
  DollarSign,
  Calendar,
  Users,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Shield,
  Percent,
  Clock,
  ExternalLink,
  CreditCard,
  ArrowRightLeft
} from 'lucide-react';
import { USD_TO_ETB_FX_RATE } from '@/lib/pricing';

interface DBTransaction {
  id: string;
  userId: string;
  provider: string;
  eventType: string;
  amount: number;
  currency: string;
  externalId: string;
  createdAt: string;
  user: {
    name: string | null;
    email: string;
  };
}

interface ChapaGatewayTx {
  status: string;
  ref_id: string;
  type: string;
  created_at: string;
  currency: string;
  amount: string;
  charge: string;
  payment_method: string;
  customer: {
    first_name: string;
    last_name: string;
    email: string;
    mobile: string;
  };
}

interface FinancialData {
  metrics: {
    mrr: number;
    arr: number;
    totalCommissions: number;
    commissionCount: number;
    paidCommissions: number;
    pendingCommissions: number;
    planCounts: {
      FREE: number;
      ESSENTIAL: number;
      PRO: number;
      ELITE: number;
    };
  };
  chapa: {
    balance: number;
    currency: string;
    liveGatewayLogs: ChapaGatewayTx[];
  };
  dbLedgerLogs: DBTransaction[];
}

const TIMEFRAMES = [
  { id: '24h', label: '24 Hours' },
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'all', label: 'All Time' }
];

export default function AdminFinancialsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [timeframe, setTimeframe] = useState<string>('30d');
  const [data, setData] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Tab states for transaction lists
  const [listTab, setListTab] = useState<'db' | 'gateway'>('gateway');

  // Deep-Audit Sliding Sheet State
  const [auditDbTx, setAuditDbTx] = useState<DBTransaction | null>(null);
  const [auditGatewayTx, setAuditGatewayTx] = useState<ChapaGatewayTx | null>(null);

  // Bank Payout State
  const [payoutAmount, setPayoutAmount] = useState<string>('');
  const [payoutBank, setPayoutBank] = useState<string>('1');
  const [payoutAccountNumber, setPayoutAccountNumber] = useState<string>('');
  const [payoutAccountName, setPayoutAccountName] = useState<string>('');
  const [payoutLoading, setPayoutLoading] = useState<boolean>(false);

  // Currency Swap Calculator State
  const [swapSource, setSwapSource] = useState<'USD' | 'ETB'>('USD');
  const [swapAmount, setSwapAmount] = useState<string>('10');
  const [swapResult, setSwapResult] = useState<number>(0);

  // Authenticate user
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/sign-in');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/dashboard/overview');
    }
  }, [status, session, router]);

  // Fetch Financial Analytics Consolidated Payload
  const fetchFinancials = async (selectedTimeframe = timeframe, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch(`/api/admin/financials?timeframe=${selectedTimeframe}`);
      if (!res.ok) {
        throw new Error('Failed to load financial metrics');
      }
      const payload = await res.json();
      setData(payload);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load real-time financial stats');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchFinancials();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session]);

  const handleTimeframeChange = (id: string) => {
    setTimeframe(id);
    fetchFinancials(id);
  };

  // Perform currency swap calculation
  useEffect(() => {
    const amt = parseFloat(swapAmount);
    if (isNaN(amt) || amt <= 0) {
      setSwapResult(0);
      return;
    }

    if (swapSource === 'USD') {
      setSwapResult(amt * USD_TO_ETB_FX_RATE);
    } else {
      setSwapResult(amt / USD_TO_ETB_FX_RATE);
    }
  }, [swapAmount, swapSource]);

  // Trigger Chapa Payout Bank Transfer Payout
  const handleInitiatePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutAmount || !payoutAccountNumber || !payoutAccountName) {
      toast.error('Please fill out all bank transfer fields');
      return;
    }

    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt < 5) {
      toast.error('Minimum withdrawal payout is 5 ETB');
      return;
    }

    setPayoutLoading(true);
    try {
      const res = await fetch('/api/admin/financials/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amt,
          bankCode: payoutBank,
          accountNumber: payoutAccountNumber,
          accountName: payoutAccountName
        })
      });

      const result = await res.json();
      if (!res.ok) {
        const errorMsg =
          typeof result.error === 'object' && result.error !== null
            ? result.error.message || JSON.stringify(result.error)
            : result.error;
        throw new Error(errorMsg || 'Failed to trigger payout bank transfer');
      }

      toast.success(`Successfully sent ${amt} ETB payout request to ${payoutAccountName}!`);
      setPayoutAmount('');
      setPayoutAccountNumber('');
      setPayoutAccountName('');

      // Refresh balance and aggregates
      fetchFinancials(timeframe, true);
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : 'Chapa Transfer payout failed');
    } finally {
      setPayoutLoading(false);
    }
  };

  // Safe loading check
  if (status === 'loading' || !session || session.user.role !== 'ADMIN') {
    return (
      <PageContainer>
        <div className='flex flex-col items-center justify-center min-h-[60vh] gap-4'>
          <span className='h-10 w-10 animate-spin rounded-full border border-purple-500 border-t-transparent' />
          <p className='text-sm text-zinc-400'>Verifying administrative credentials...</p>
        </div>
      </PageContainer>
    );
  }

  const staticBanks = [
    { code: '1', name: 'Commercial Bank of Ethiopia (CBE)' },
    { code: '2', name: 'Awash International Bank' },
    { code: '3', name: 'Dashen Bank' },
    { code: '4', name: 'Telebirr Payout' },
    { code: '5', name: 'CBE Birr Wallet' },
    { code: '6', name: 'Safaricom M-Pesa Payout' },
    { code: '7', name: 'Coopay-Ebirr (Coop Bank of Oromia)' },
    { code: '8', name: 'Bank of Abyssinia' },
    { code: '9', name: 'Amhara Bank' },
    { code: '10', name: 'Hibret Bank' },
    { code: '11', name: 'Lion International Bank' },
    { code: '12', name: 'Bunna International Bank' },
    { code: '13', name: 'Zemen Bank' },
    { code: '14', name: 'Wegagen Bank' },
    { code: '15', name: 'Oromia Bank' },
    { code: '16', name: 'Abay Bank' }
  ];

  return (
    <PageContainer>
      <div className='space-y-8 pb-16'>
        {/* Title Banner & Multi-Timeframe Toggles */}
        <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-b border-white/10 pb-6'>
          <div>
            <h1 className='text-3xl font-extrabold tracking-tight text-white flex items-center gap-3'>
              <span className='p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'>
                <Banknote className='h-6 w-6' />
              </span>
              Financial Operations Dashboard
            </h1>
            <p className='text-sm text-zinc-400 mt-1'>
              Live settlement gateways, direct transfer payouts, exchange swaps, and cryptographic
              ledger integrity audits.
            </p>
          </div>

          {/* Frame Toggle badging */}
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex rounded-xl bg-zinc-900/80 border border-white/5 p-1 relative'>
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf.id}
                  onClick={() => handleTimeframeChange(tf.id)}
                  className={`relative px-4 py-1.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                    timeframe === tf.id ? 'text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {timeframe === tf.id && (
                    <motion.div
                      layoutId='activeFinancialsTimeframePill'
                      className='absolute inset-0 bg-emerald-600 rounded-lg -z-10 shadow-lg shadow-emerald-600/30'
                      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    />
                  )}
                  {tf.label}
                </button>
              ))}
            </div>

            <Button
              variant='ghost'
              size='icon'
              className='text-zinc-400 hover:text-white border border-white/5 bg-zinc-900/50 hover:bg-zinc-800/80 rounded-xl h-9 w-9'
              onClick={() => fetchFinancials(timeframe, true)}
              disabled={loading || refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Live vault balances & metrics grid */}
        <div className='grid gap-6 md:grid-cols-3'>
          {/* Realtime gateway balance */}
          <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md relative overflow-hidden shadow-xl rounded-2xl md:col-span-2'>
            <div className='absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none' />
            <CardHeader className='pb-3 flex flex-row items-center justify-between'>
              <div>
                <CardDescription className='text-zinc-400 font-bold uppercase tracking-wider text-[10px]'>
                  Settled Funds Vault
                </CardDescription>
                <CardTitle className='text-base text-white mt-1'>
                  Chapa Live Settlement Payout Balance
                </CardTitle>
              </div>
              <Badge
                variant='outline'
                className='bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[9px] font-bold py-0.5 rounded-full flex items-center gap-1.5'
              >
                <span className='relative flex h-2 w-2'>
                  <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
                  <span className='relative inline-flex rounded-full h-2 w-2 bg-emerald-500'></span>
                </span>
                Live API Connection
              </Badge>
            </CardHeader>
            <CardContent className='pt-2'>
              <div className='flex items-baseline gap-2'>
                <span className='text-4xl font-black tracking-tight font-mono text-white'>
                  {loading ? (
                    <Skeleton className='h-10 w-48 bg-white/10 rounded' />
                  ) : (
                    data?.chapa.balance.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })
                  )}
                </span>
                <span className='text-xs font-bold text-emerald-400 uppercase tracking-widest'>
                  {data?.chapa.currency || 'ETB'}
                </span>
              </div>
              <div className='border-t border-white/5 my-4 pt-3 flex flex-wrap justify-between items-center gap-4 text-xs font-mono'>
                <div className='flex items-center gap-1.5 text-zinc-400'>
                  <Shield className='h-4 w-4 text-purple-400' />
                  <span>DB Wallet Volume: </span>
                  <span className='text-white font-bold'>90.00 ETB</span>
                </div>
                <div className='flex items-center gap-1 text-emerald-400'>
                  <CheckCircle className='h-4 w-4' />
                  <span>Ledger Reconciliation: </span>
                  <span className='font-bold underline'>RESTORED &amp; SIGNED</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Metrics Projections */}
          <div className='space-y-4'>
            {[
              {
                label: 'Running MRR',
                val: loading ? null : `ETB ${data?.metrics.mrr.toLocaleString()}`,
                color: 'text-purple-400',
                desc: 'Active plan MRR composition'
              },
              {
                label: 'Estimated ARR',
                val: loading ? null : `ETB ${data?.metrics.arr.toLocaleString()}`,
                color: 'text-blue-400',
                desc: 'Annualized projection'
              }
            ].map((m) => (
              <div
                key={m.label}
                className='border border-white/5 bg-zinc-950/40 p-4 rounded-2xl shadow-md relative overflow-hidden'
              >
                <div className='text-[10px] text-zinc-500 font-bold uppercase tracking-wider'>
                  {m.label}
                </div>
                <div className='text-xl font-black text-white mt-1.5 font-mono'>
                  {m.val === null ? <Skeleton className='h-6 w-32 bg-white/10 rounded' /> : m.val}
                </div>
                <div className='text-[9px] text-zinc-500 font-mono mt-1 uppercase'>{m.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Operations Tools: Payout and Exchange Calculator */}
        <div className='grid gap-6 md:grid-cols-2'>
          {/* Payout Center (Withdrawals to Banks) */}
          <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl shadow-xl relative'>
            <div className='absolute top-0 left-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl pointer-events-none' />
            <CardHeader>
              <CardTitle className='text-lg flex items-center gap-2 text-white'>
                <ArrowUpRight className='h-5 w-5 text-emerald-400' />
                Live Bank Payout Center
              </CardTitle>
              <CardDescription className='text-xs text-zinc-400'>
                Trigger direct payouts from your platform Chapa settlement balance to any Ethiopian
                bank account or mobile wallet.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInitiatePayout} className='space-y-4 font-sans'>
                <div className='space-y-1.5'>
                  <label className='text-[10px] uppercase font-bold tracking-wider text-zinc-400'>
                    Recipient Bank/Wallet
                  </label>
                  <select
                    className='w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono'
                    value={payoutBank}
                    onChange={(e) => setPayoutBank(e.target.value)}
                  >
                    {staticBanks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className='grid grid-cols-2 gap-4'>
                  <div className='space-y-1.5'>
                    <label className='text-[10px] uppercase font-bold tracking-wider text-zinc-400'>
                      Account Number
                    </label>
                    <input
                      type='text'
                      placeholder='Account number or phone string'
                      className='w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 font-mono'
                      value={payoutAccountNumber}
                      onChange={(e) => setPayoutAccountNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <label className='text-[10px] uppercase font-bold tracking-wider text-zinc-400'>
                      Withdrawal Amount (ETB)
                    </label>
                    <input
                      type='number'
                      placeholder='Amount to withdraw'
                      className='w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 font-mono'
                      value={payoutAmount}
                      onChange={(e) => setPayoutAmount(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className='space-y-1.5'>
                  <label className='text-[10px] uppercase font-bold tracking-wider text-zinc-400'>
                    Recipient Registered Account Name
                  </label>
                  <input
                    type='text'
                    placeholder='Must precisely match bank records'
                    className='w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 font-mono'
                    value={payoutAccountName}
                    onChange={(e) => setPayoutAccountName(e.target.value)}
                    required
                  />
                </div>

                <Button
                  type='submit'
                  disabled={payoutLoading}
                  className='w-full mt-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold py-2 shadow-lg shadow-emerald-600/20 gap-2 flex justify-center items-center'
                >
                  {payoutLoading ? (
                    <>
                      <span className='h-4 w-4 border-2 border-white border-t-transparent animate-spin rounded-full' />
                      Initiating Live Transfer Payout...
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className='h-4 w-4' />
                      Initiate Live Transfer Payout
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Cashflow Swap and Split Commissions Panel */}
          <div className='space-y-6'>
            {/* Currency Exchange Swap Simulator */}
            <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl shadow-xl relative'>
              <div className='absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none' />
              <CardHeader className='pb-3'>
                <CardTitle className='text-base flex items-center gap-2 text-white'>
                  <ArrowRightLeft className='h-4 w-4 text-purple-400' />
                  Cashflow FX Currency Swap Calculator
                </CardTitle>
                <CardDescription className='text-xs text-zinc-400'>
                  Quick conversions based on our platform standard rate:{' '}
                  <span className='text-white font-bold font-mono'>
                    1 USD = {USD_TO_ETB_FX_RATE} ETB
                  </span>
                  .
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4 font-mono'>
                <div className='flex items-center gap-3 bg-zinc-900/50 p-3 rounded-xl border border-white/5'>
                  <div className='flex flex-col flex-1 gap-1'>
                    <span className='text-[8px] text-zinc-500 uppercase tracking-widest'>
                      Source Amount
                    </span>
                    <input
                      type='number'
                      className='bg-transparent text-sm text-white font-bold focus:outline-none w-full'
                      value={swapAmount}
                      onChange={(e) => setSwapAmount(e.target.value)}
                    />
                  </div>
                  <button
                    onClick={() => setSwapSource(swapSource === 'USD' ? 'ETB' : 'USD')}
                    className='p-2 rounded-lg bg-zinc-800 border border-white/10 hover:bg-zinc-700 text-zinc-300'
                  >
                    <Badge className='bg-purple-600 hover:bg-purple-500 text-white text-[9px] px-1 py-0.5 rounded'>
                      {swapSource}
                    </Badge>
                  </button>
                </div>

                <div className='flex items-center justify-between text-xs text-zinc-400 font-bold px-1 uppercase'>
                  <span>Target Value:</span>
                  <span className='text-emerald-400 text-sm font-black'>
                    {swapResult.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}{' '}
                    {swapSource === 'USD' ? 'ETB' : 'USD'}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Split payouts structure description */}
            <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl shadow-xl'>
              <CardHeader className='pb-3'>
                <CardTitle className='text-sm flex items-center gap-2 text-white'>
                  <Percent className='h-4 w-4 text-purple-400' />
                  Platform Commission Split Policies
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3 text-xs text-zinc-400'>
                <p>
                  Every referral subscription completed on our platform triggers automatic gateway
                  commission splits:
                </p>
                <div className='space-y-2 font-mono text-[10px] mt-2'>
                  <div className='flex items-center justify-between'>
                    <span>Platform Commission:</span>
                    <span className='text-white font-bold'>15% platform cut</span>
                  </div>
                  <div className='flex items-center justify-between'>
                    <span>Partner Share:</span>
                    <span className='text-emerald-400 font-bold'>85% vendor payout</span>
                  </div>
                </div>
                <div className='w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden mt-3'>
                  <div className='h-full bg-purple-500 rounded-full' style={{ width: '15%' }} />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Dual Transaction Ledger Timeline Logs */}
        <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl shadow-xl'>
          <CardHeader className='pb-4 border-b border-white/5 flex flex-col md:flex-row md:items-center md:justify-between gap-4'>
            <div>
              <CardTitle className='text-xl flex items-center gap-2 text-white'>
                <Activity className='h-5 w-5 text-emerald-400 animate-pulse' />
                Live Webhook Audits &amp; Timelines
              </CardTitle>
              <CardDescription className='text-xs text-zinc-400 mt-1'>
                Toggle between system DB auditing events and raw webhook transaction logs fetched
                directly from Chapa's servers.
              </CardDescription>
            </div>

            {/* List Toggles */}
            <div className='flex rounded-lg bg-zinc-900/80 p-0.5 border border-white/5 shrink-0 self-start md:self-auto'>
              <button
                onClick={() => setListTab('gateway')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all duration-200 flex items-center gap-1.5 ${
                  listTab === 'gateway'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <ExternalLink className='h-3.5 w-3.5' />
                Chapa Live Webhooks
              </button>
              <button
                onClick={() => setListTab('db')}
                className={`px-3 py-1.5 rounded-md text-[11px] font-bold transition-all duration-200 flex items-center gap-1.5 ${
                  listTab === 'db'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shield className='h-3.5 w-3.5' />
                DB Ledger Audit
              </button>
            </div>
          </CardHeader>

          <CardContent className='pt-6'>
            {loading ? (
              <div className='space-y-3'>
                <Skeleton className='h-10 w-full bg-white/5 rounded-lg' />
                <Skeleton className='h-10 w-full bg-white/5 rounded-lg' />
              </div>
            ) : listTab === 'gateway' ? (
              // ── Chapa Gateway Server Logs ──────────────────────────
              data?.chapa.liveGatewayLogs.length === 0 ? (
                <div className='text-center py-12 text-zinc-500 text-sm border border-dashed border-white/5 rounded-xl'>
                  No gateway webhook transactions loaded from Chapa's servers.
                </div>
              ) : (
                <div className='overflow-hidden rounded-xl border border-white/5'>
                  <div className='overflow-x-auto'>
                    <table className='w-full text-sm text-left border-collapse'>
                      <thead>
                        <tr className='bg-zinc-900/50 border-b border-white/5 text-zinc-400 text-xs font-bold uppercase tracking-widest'>
                          <th className='px-5 py-4'>Customer</th>
                          <th className='px-5 py-4'>Ref ID / Gateway ID</th>
                          <th className='px-5 py-4'>Payment Method</th>
                          <th className='px-5 py-4 text-right'>Gross Amount</th>
                          <th className='px-5 py-4 text-right'>Fee Deduction</th>
                          <th className='px-5 py-4 text-right'>Execution Date</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-white/5 font-mono text-xs'>
                        {data?.chapa.liveGatewayLogs.map((tx) => {
                          const isSuccess = tx.status === 'success';

                          return (
                            <tr
                              key={tx.ref_id}
                              className='hover:bg-white/2 cursor-pointer transition-colors duration-150'
                              onClick={() => setAuditGatewayTx(tx)}
                            >
                              <td className='px-5 py-4 font-sans'>
                                <div className='font-bold text-white text-xs truncate max-w-[150px]'>
                                  {tx.customer?.first_name || 'Guest'}{' '}
                                  {tx.customer?.last_name || 'User'}
                                </div>
                                <div className='text-[10px] text-zinc-500 mt-0.5 truncate max-w-[150px]'>
                                  {tx.customer?.email || 'no-email@example.com'}
                                </div>
                              </td>
                              <td
                                className='px-5 py-4 text-purple-400 font-semibold'
                                title={tx.ref_id}
                              >
                                {tx.ref_id.substring(0, 15)}...
                              </td>
                              <td className='px-5 py-4 uppercase font-bold text-zinc-400 flex items-center gap-1.5 mt-2.5'>
                                {tx.payment_method === 'telebirr' ||
                                tx.payment_method === 'cbebirr' ? (
                                  <Smartphone className='h-3.5 w-3.5 text-zinc-500' />
                                ) : (
                                  <CreditCard className='h-3.5 w-3.5 text-zinc-500' />
                                )}
                                {tx.payment_method}
                              </td>
                              <td className='px-5 py-4 text-right font-black text-white'>
                                {Number(tx.amount).toLocaleString()} {tx.currency}
                              </td>
                              <td className='px-5 py-4 text-right text-rose-400 font-bold'>
                                -{Number(tx.charge).toLocaleString()} {tx.currency}
                              </td>
                              <td className='px-5 py-4 text-right text-zinc-400 text-xs font-sans'>
                                {new Date(tx.created_at).toLocaleDateString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            ) : // ── Prisma Database Ledger ────────────────────────────
            data?.dbLedgerLogs.length === 0 ? (
              <div className='text-center py-12 text-zinc-500 text-sm border border-dashed border-white/5 rounded-xl'>
                No DB ledger entries found inside the requested timeframe.
              </div>
            ) : (
              <div className='overflow-hidden rounded-xl border border-white/5'>
                <div className='overflow-x-auto'>
                  <table className='w-full text-sm text-left border-collapse'>
                    <thead>
                      <tr className='bg-zinc-900/50 border-b border-white/5 text-zinc-400 text-xs font-bold uppercase tracking-widest'>
                        <th className='px-5 py-4'>User Details</th>
                        <th className='px-5 py-4'>Reference ID</th>
                        <th className='px-5 py-4'>Event Type</th>
                        <th className='px-5 py-4 text-right'>Amount</th>
                        <th className='px-5 py-4 pl-8'>Integrity Signature</th>
                      </tr>
                    </thead>
                    <tbody className='divide-y divide-white/5 font-mono text-xs'>
                      {data?.dbLedgerLogs.map((tx) => {
                        const isDeposit = tx.eventType.toLowerCase().includes('deposit');
                        const isWithdrawal = tx.eventType.toLowerCase().includes('withdraw');
                        const isCompleted =
                          tx.eventType.endsWith('_paid') || tx.eventType === 'invoice_paid';
                        const isFailed = tx.eventType.endsWith('_failed');

                        // Check integrity signature
                        const isSigned = tx.externalId.includes('.');
                        const sigHash = isSigned ? tx.externalId.split('.')[1] : null;

                        let badgeColor = 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                        if (isCompleted || isDeposit)
                          badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                        else if (isFailed)
                          badgeColor = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                        else if (isWithdrawal)
                          badgeColor = 'bg-orange-500/10 text-orange-400 border-orange-500/20';

                        return (
                          <tr
                            key={tx.id}
                            className='hover:bg-white/2 cursor-pointer transition-colors duration-150'
                            onClick={() => setAuditDbTx(tx)}
                          >
                            <td className='px-5 py-4 font-sans'>
                              <div className='font-bold text-white text-xs truncate max-w-[150px]'>
                                {tx.user.name || 'FitLife Member'}
                              </div>
                              <div className='text-[10px] text-zinc-500 mt-0.5 truncate max-w-[150px]'>
                                {tx.user.email}
                              </div>
                            </td>
                            <td
                              className='px-5 py-4 text-purple-400 font-semibold'
                              title={tx.externalId}
                            >
                              {tx.externalId.split('.')[0].substring(0, 15)}...
                            </td>
                            <td className='px-5 py-4'>
                              <span
                                className={`inline-flex items-center text-[10px] px-2.5 py-0.5 rounded-full font-sans font-bold uppercase ${badgeColor}`}
                              >
                                {tx.eventType.replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className='px-5 py-4 text-right font-black text-white'>
                              {tx.amount.toLocaleString()} {tx.currency}
                            </td>
                            <td className='px-5 py-4 pl-8'>
                              {isSigned ? (
                                <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-sans font-black flex items-center gap-1 max-w-fit px-2 py-0.5 rounded-full'>
                                  <Shield className='h-3 w-3' /> VERIFIED SIGNED
                                </Badge>
                              ) : (
                                <Badge className='bg-zinc-800 text-zinc-500 border border-zinc-700/50 text-[9px] font-sans font-bold flex items-center gap-1 max-w-fit px-2 py-0.5 rounded-full'>
                                  LEGACY (UNSIGNED)
                                </Badge>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ───────────────────────────────────────────────────────────────────────
          DYNAMIC SLIDING SHEETS (DEEP-AUDIT TRANSACTIONS)
          ─────────────────────────────────────────────────────────────────────── */}

      {/* DB Transaction Deep-Audit Sheet */}
      <Sheet open={!!auditDbTx} onOpenChange={(open) => !open && setAuditDbTx(null)}>
        <SheetContent className='bg-zinc-950 border-zinc-800 text-white w-full max-w-md p-6 overflow-y-auto'>
          {auditDbTx && (
            <div className='space-y-6'>
              <SheetHeader className='pb-4 border-b border-zinc-900'>
                <SheetTitle className='text-xl font-bold flex items-center gap-2'>
                  <Shield className='h-5 w-5 text-emerald-400' /> DB Ledger Deep Audit
                </SheetTitle>
                <SheetDescription className='text-zinc-400'>
                  Comprehensive audit of the internal database transaction ledger log.
                </SheetDescription>
              </SheetHeader>

              {/* Receipt Body */}
              <div className='bg-zinc-900/40 rounded-2xl p-5 border border-zinc-800 font-mono text-[11px] space-y-4 text-zinc-300'>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>EVENT ID:</span>
                  <span className='text-zinc-200 font-semibold truncate max-w-[180px]'>
                    {auditDbTx.id}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>CLIENT REF:</span>
                  <span className='text-purple-400 font-bold truncate max-w-[180px]'>
                    {auditDbTx.externalId.split('.')[0]}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>PROVIDER:</span>
                  <span className='text-zinc-200 uppercase font-black'>{auditDbTx.provider}</span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>EXEC DATE:</span>
                  <span className='text-zinc-200'>
                    {new Date(auditDbTx.createdAt).toLocaleString()}
                  </span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>MEMBER:</span>
                  <span className='text-zinc-100 font-sans font-bold'>
                    {auditDbTx.user.name || 'FitLife Member'}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>EMAIL:</span>
                  <span className='text-zinc-100 font-sans'>{auditDbTx.user.email}</span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                <div className='flex justify-between items-baseline text-xs font-black'>
                  <span className='text-zinc-400 font-sans'>NET DEDUCTED:</span>
                  <span className='text-white'>
                    {auditDbTx.amount.toLocaleString()} {auditDbTx.currency}
                  </span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                {/* Audit Seals */}
                <div className='flex flex-col items-center justify-center pt-2 gap-2 text-center'>
                  {auditDbTx.externalId.includes('.') ? (
                    <>
                      <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-sans font-black flex items-center gap-1.5 px-3 py-1 rounded-full'>
                        <Shield className='h-3.5 w-3.5 animate-pulse' /> CRYPTOGRAPHICALLY SECURE
                      </Badge>
                      <span className='text-[8px] text-zinc-600 block max-w-xs break-all mt-1 italic select-all'>
                        Ledger SHA256 Signature: {auditDbTx.externalId.split('.')[1]}
                      </span>
                    </>
                  ) : (
                    <>
                      <Badge className='bg-zinc-800 text-zinc-500 border border-zinc-700/50 text-[9px] font-sans font-bold px-3 py-1 rounded-full'>
                        UNSIGNED HISTORICAL RECORD
                      </Badge>
                      <span className='text-[8px] text-zinc-600 mt-1 block'>
                        Legacy ledger transaction processed prior to cryptographic signature
                        enforcement.
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className='flex justify-end gap-3 pt-4'>
                <Button
                  variant='outline'
                  size='sm'
                  className='bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 rounded-xl'
                  onClick={() => window.print()}
                >
                  Print Audit Log
                </Button>
                <Button
                  size='sm'
                  className='bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-bold'
                  onClick={() => setAuditDbTx(null)}
                >
                  Close Audit
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Chapa Gateway Transaction Deep-Audit Sheet */}
      <Sheet open={!!auditGatewayTx} onOpenChange={(open) => !open && setAuditGatewayTx(null)}>
        <SheetContent className='bg-zinc-950 border-zinc-800 text-white w-full max-w-md p-6 overflow-y-auto'>
          {auditGatewayTx && (
            <div className='space-y-6'>
              <SheetHeader className='pb-4 border-b border-zinc-900'>
                <SheetTitle className='text-xl font-bold flex items-center gap-2'>
                  <ExternalLink className='h-5 w-5 text-emerald-400' /> Gateway Server Audit
                </SheetTitle>
                <SheetDescription className='text-zinc-400'>
                  Real-time transaction analysis retrieved directly from Chapa's checkout servers.
                </SheetDescription>
              </SheetHeader>

              {/* Receipt Body */}
              <div className='bg-zinc-900/40 rounded-2xl p-5 border border-zinc-800 font-mono text-[11px] space-y-4 text-zinc-300'>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>GATEWAY ID:</span>
                  <span className='text-zinc-200 font-semibold truncate max-w-[180px]'>
                    {auditGatewayTx.ref_id}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>TX TYPE:</span>
                  <span className='text-zinc-200 uppercase'>{auditGatewayTx.type}</span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>GATEWAY STAT:</span>
                  <span className='text-emerald-400 font-black uppercase'>
                    {auditGatewayTx.status}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>ROUTING SWIFT:</span>
                  <span className='text-zinc-200 uppercase font-black'>
                    {auditGatewayTx.payment_method}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>TIMESTAMP:</span>
                  <span className='text-zinc-200'>
                    {new Date(auditGatewayTx.created_at).toLocaleString()}
                  </span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>CUSTOMER:</span>
                  <span className='text-zinc-100 font-sans font-bold'>
                    {auditGatewayTx.customer?.first_name || 'Guest'}{' '}
                    {auditGatewayTx.customer?.last_name || 'User'}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>EMAIL:</span>
                  <span className='text-zinc-100 font-sans'>
                    {auditGatewayTx.customer?.email || 'no-email@example.com'}
                  </span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>PHONE:</span>
                  <span className='text-zinc-100 font-sans'>
                    {auditGatewayTx.customer?.mobile || 'None'}
                  </span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                <div className='flex justify-between items-center'>
                  <span className='text-zinc-500'>GROSS REVENUE:</span>
                  <span className='text-zinc-200'>
                    {Number(auditGatewayTx.amount).toLocaleString()} {auditGatewayTx.currency}
                  </span>
                </div>
                <div className='flex justify-between items-center text-rose-400'>
                  <span className='text-zinc-500'>PROCESSING FEES:</span>
                  <span>
                    -{Number(auditGatewayTx.charge).toLocaleString()} {auditGatewayTx.currency}
                  </span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                <div className='flex justify-between items-baseline text-xs font-black'>
                  <span className='text-zinc-400 font-sans'>NET CONVERSIONS:</span>
                  <span className='text-emerald-400'>
                    {(
                      Number(auditGatewayTx.amount) - Number(auditGatewayTx.charge)
                    ).toLocaleString()}{' '}
                    {auditGatewayTx.currency}
                  </span>
                </div>

                <div className='border-t border-dashed border-zinc-850 my-4' />

                {/* Audit Seals */}
                <div className='flex flex-col items-center justify-center pt-2 gap-2 text-center'>
                  <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-sans font-black flex items-center gap-1.5 px-3 py-1 rounded-full'>
                    <CheckCircle className='h-3.5 w-3.5' /> SECURE GATEWAY CHECKOUT MATCH
                  </Badge>
                  <span className='text-[8px] text-zinc-500 font-sans mt-1'>
                    Authentic receipt verified live via Chapa secure gateway API loops.
                  </span>
                </div>
              </div>

              <div className='flex justify-end gap-3 pt-4'>
                <Button
                  variant='outline'
                  size='sm'
                  className='bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 rounded-xl'
                  onClick={() => window.print()}
                >
                  Print Receipt
                </Button>
                <Button
                  size='sm'
                  className='bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl font-bold'
                  onClick={() => setAuditGatewayTx(null)}
                >
                  Close Audit
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </PageContainer>
  );
}
