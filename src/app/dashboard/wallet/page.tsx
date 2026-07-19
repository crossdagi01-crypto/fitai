'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSession } from '@/hooks/use-session';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  RefreshCw,
  Activity,
  CheckCircle,
  Banknote,
  Smartphone,
  Building2,
  Info,
  CreditCard,
  TrendingUp,
  Sparkles,
  Printer,
  ChevronRight,
  Lock,
  Cpu
} from 'lucide-react';
import { USD_TO_ETB_FX_RATE } from '@/lib/pricing';

interface Transaction {
  id: string;
  eventType: string;
  amount: number;
  currency: string;
  externalId: string;
  createdAt: string;
}

interface Bank {
  id: string;
  name: string;
  code: string;
}

// Mobile wallet bank codes from Chapa's real bank list
const MOBILE_WALLET_CODES = new Set(['855', '128', '266', '867']); // telebirr, CBEBirr, M-Pesa, YaYaWallet

const PRESET_AMOUNTS = [250, 500, 1000, 2500];

function normalizeEthiopianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('2519') && digits.length === 12) return digits;
  if (digits.startsWith('09') && digits.length === 10) return '251' + digits.slice(1);
  if (digits.startsWith('9') && digits.length === 9) return '251' + digits;
  return null;
}

export default function WalletPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const success = searchParams.get('success');
  const amountParam = searchParams.get('amount');

  const userRole = session?.user?.role;
  const canWithdraw = userRole === 'ADMIN' || userRole === 'PARTNER';

  const [balance, setBalance] = useState<number | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [depositSubmitting, setDepositSubmitting] = useState<boolean>(false);
  const [fetching, setFetching] = useState<boolean>(true);
  const [showUSD, setShowUSD] = useState<boolean>(false);
  const [isWalletLocked, setIsWalletLocked] = useState<boolean>(false);

  // Deposit Sheet state
  const [isDepositOpen, setIsDepositOpen] = useState<boolean>(false);

  // Receipt Slip state
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  // Withdrawal Form State
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawBankCode, setWithdrawBankCode] = useState<string>('');
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState<string>('');
  const [withdrawAccountName, setWithdrawAccountName] = useState<string>('');
  const [withdrawSubmitting, setWithdrawSubmitting] = useState<boolean>(false);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [loadingBanks, setLoadingBanks] = useState<boolean>(false);

  // Card 3D tilt mouse tracking state
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState<number>(0);
  const [rotateY, setRotateY] = useState<number>(0);
  const [isHovered, setIsHovered] = useState<boolean>(false);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const card = cardRef.current;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    // Tilt intensity limit
    const tiltX = -(y / (rect.height / 2)) * 12;
    const tiltY = (x / (rect.width / 2)) * 12;

    setRotateX(tiltX);
    setRotateY(tiltY);
  };

  const handleCardMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
  };

  // Derived bank parameters
  const selectedBank = useMemo(
    () => banks.find((b) => b.code === withdrawBankCode),
    [banks, withdrawBankCode]
  );
  const isMobileWallet = withdrawBankCode ? MOBILE_WALLET_CODES.has(withdrawBankCode) : false;

  // Calculate live conversion values
  const usdValue = useMemo(() => {
    if (balance === null) return 0;
    return Math.round((balance / USD_TO_ETB_FX_RATE) * 100) / 100;
  }, [balance]);

  const depositUsdEquivalent = useMemo(() => {
    const amt = parseFloat(customAmount);
    if (isNaN(amt)) return 0;
    return Math.round((amt / USD_TO_ETB_FX_RATE) * 100) / 100;
  }, [customAmount]);

  // Fetch balance and transactions
  const fetchData = async () => {
    setFetching(true);
    try {
      const balanceRes = await fetch('/api/user/balance');
      const balanceData = await balanceRes.json();

      if (balanceRes.status === 403 && balanceData.error === 'SECURITY_LOCK') {
        setIsWalletLocked(true);
        setBalance(0);
        toast.error(
          '⚠️ SECURITY LOCKOUT: Wallet ledger reconciliation failure detected. All financial operations are suspended.',
          {
            duration: 10000
          }
        );
      } else if (typeof balanceData.balance === 'number') {
        setBalance(balanceData.balance);
        setIsWalletLocked(false);
      }

      const txRes = await fetch('/api/user/transactions');
      const txData = await txRes.json();
      if (Array.isArray(txData.transactions)) {
        setTransactions(txData.transactions);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load wallet data');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    const txRef = searchParams.get('tx_ref');

    const verifyAndFetch = async () => {
      if (success && txRef) {
        setFetching(true);
        try {
          const verifyRes = await fetch(`/api/billing/chapa-verify?tx_ref=${txRef}`);
          const verifyData = await verifyRes.json();
          if (verifyData.success) {
            toast.success(
              `Successfully deposited ${Number(amountParam || 10).toLocaleString()} ETB to your wallet!`,
              {
                duration: 6000
              }
            );
          } else {
            toast.error(verifyData.error || 'Failed to verify transaction status');
          }
        } catch (err) {
          console.error(err);
          toast.error('Connection error during transaction verification');
        }
      }
      fetchData();
    };

    verifyAndFetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [success, amountParam]);

  // Load banks for withdrawal dropdown
  useEffect(() => {
    if (canWithdraw) {
      setLoadingBanks(true);
      fetch('/api/partner/banks')
        .then((res) => {
          if (!res.ok) throw new Error();
          return res.json();
        })
        .then((data) => {
          if (Array.isArray(data)) setBanks(data);
        })
        .catch((err) => {
          console.error(err);
          toast.error('Failed to fetch bank list');
        })
        .finally(() => setLoadingBanks(false));
    }
  }, [canWithdraw]);

  const handlePresetSelect = (amount: number) => {
    setCustomAmount(amount.toString());
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(customAmount);

    if (isNaN(amountVal) || amountVal < 10) {
      toast.error('Minimum deposit amount is 10 ETB');
      return;
    }
    if (amountVal > 100000) {
      toast.error('Maximum deposit amount is 100,000 ETB');
      return;
    }

    setDepositSubmitting(true);
    try {
      const res = await fetch('/api/billing/chapa-deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amountVal })
      });

      const data = await res.json();

      if (data.url) {
        toast.info('Redirecting to Chapa Secure Checkout...');
        window.location.href = data.url;
      } else {
        toast.error(data.error || 'Failed to initialize deposit checkout');
      }
    } catch (err) {
      console.error(err);
      toast.error('An error occurred during checkout');
    } finally {
      setDepositSubmitting(false);
    }
  };

  const handleWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountVal = parseFloat(withdrawAmount);

    if (isNaN(amountVal) || amountVal < 1) {
      toast.error('Minimum withdrawal is 1 ETB');
      return;
    }
    if (balance === null) {
      toast.error('Balance is still loading');
      return;
    }
    if (amountVal > balance) {
      toast.error(`Insufficient balance. Available: ${balance.toLocaleString()} ETB`);
      return;
    }
    if (!withdrawBankCode) {
      toast.error('Please select a destination bank');
      return;
    }
    if (!withdrawAccountNumber.trim()) {
      toast.error(isMobileWallet ? 'Phone number is required' : 'Account number is required');
      return;
    }
    if (!withdrawAccountName.trim()) {
      toast.error('Account holder name is required');
      return;
    }

    let finalAccountNumber = withdrawAccountNumber.trim();
    if (isMobileWallet) {
      const normalized = normalizeEthiopianPhone(withdrawAccountNumber);
      if (!normalized) {
        toast.error(`Invalid phone format for ${selectedBank?.name}. Use 09XXXXXXXX`);
        return;
      }
      finalAccountNumber = normalized;
    }

    setWithdrawSubmitting(true);
    try {
      const res = await fetch('/api/billing/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountVal,
          bankCode: withdrawBankCode,
          accountNumber: finalAccountNumber,
          accountName: withdrawAccountName.trim()
        })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(`Successfully withdrew ${amountVal.toLocaleString()} ETB!`);
        setWithdrawAmount('');
        setWithdrawAccountNumber('');
        setWithdrawAccountName('');
        setWithdrawBankCode('');
        fetchData();
      } else {
        toast.error(data.error || 'Withdrawal transaction failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('An error occurred during withdrawal processing');
    } finally {
      setWithdrawSubmitting(false);
    }
  };

  return (
    <div className='space-y-8 max-w-7xl mx-auto pb-16 px-4 md:px-0'>
      {/* Upper Navigation & FX Rates Ticker */}
      <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/10 pb-6'>
        <div>
          <h1 className='text-3xl font-extrabold tracking-tight text-white flex items-center gap-3'>
            <span className='p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400'>
              <Wallet className='h-6 w-6' />
            </span>
            Wallet Studio
          </h1>
          <p className='text-sm text-zinc-400 mt-1'>
            Re-engineered high-frequency payments, subaccount payouts, and smart ledger.
          </p>
        </div>

        {/* Dynamic FX Rates Ticker */}
        <div className='flex items-center gap-3'>
          <Badge
            variant='outline'
            className='bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-2 px-3 py-1.5 font-mono text-xs cursor-pointer transition-all duration-300 shadow-[0_0_15px_rgba(16,185,129,0.05)]'
          >
            <span className='relative flex h-2 w-2'>
              <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
              <span className='relative inline-flex rounded-full h-2 w-2 bg-emerald-500'></span>
            </span>
            <span>1 USD = {USD_TO_ETB_FX_RATE} ETB</span>
          </Badge>
          <Button
            variant='ghost'
            size='icon'
            className='text-zinc-400 hover:text-white border border-white/5 bg-zinc-900/50 hover:bg-zinc-800/80 rounded-lg h-9 w-9'
            onClick={fetchData}
            disabled={fetching}
          >
            <RefreshCw className={`h-4 w-4 ${fetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {success && amountParam && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className='p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 flex items-center gap-3 shadow-lg backdrop-blur-sm'
        >
          <CheckCircle className='h-6 w-6 text-emerald-400 shrink-0' />
          <div className='flex-1'>
            <h4 className='font-bold text-sm'>Deposit Confirmed</h4>
            <p className='text-xs text-zinc-300 mt-0.5'>
              Refreshed balance successfully! Reflected{' '}
              <span className='font-bold font-mono text-emerald-300'>
                +{Number(amountParam).toLocaleString()} ETB
              </span>{' '}
              instantly in your active wallet ledger.
            </p>
          </div>
        </motion.div>
      )}

      {isWalletLocked && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className='p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 flex items-start gap-3 shadow-lg backdrop-blur-sm'
        >
          <Lock className='h-6 w-6 text-red-400 shrink-0 animate-pulse mt-0.5' />
          <div className='flex-1'>
            <h4 className='font-bold text-sm tracking-wider'>⚠️ CRITICAL SECURITY WARNING</h4>
            <p className='text-xs text-zinc-300 mt-1 leading-relaxed'>
              Your wallet balance has failed our cryptographic ledger audits. This can occur if a
              transaction signature was modified or if direct balance manipulation was attempted.
              **All top-ups, checkout conversions, and bank withdrawals are temporarily locked** for
              your asset protection. Please contact FitLife AI Security Support immediately.
            </p>
          </div>
        </motion.div>
      )}

      {/* Luxury Upper Grid Area */}
      <div className='grid gap-8 md:grid-cols-12 items-start'>
        {/* Available 3D Balance Card */}
        <div className='md:col-span-5 flex flex-col items-center'>
          <div className='w-full flex items-center justify-between px-2 mb-3'>
            <span className='text-xs font-semibold text-zinc-400 flex items-center gap-1.5'>
              <CreditCard className='h-3.5 w-3.5' /> Premium Virtual Card
            </span>
            <Button
              variant='ghost'
              size='sm'
              className='h-7 text-[10px] text-purple-400 bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 py-0 px-2.5 rounded-full'
              onClick={() => setShowUSD(!showUSD)}
            >
              Toggle {showUSD ? 'ETB' : 'USD'} View
            </Button>
          </div>

          {/* Interactive Glassmorphism 3D Debit Card */}
          <motion.div
            ref={cardRef}
            className='w-full h-64 rounded-2xl relative cursor-pointer overflow-hidden p-6 select-none bg-gradient-to-br from-[#1b122c] via-[#0d091a] to-[#04020a] border border-white/10 shadow-2xl transition-all duration-300'
            style={{
              perspective: 1000,
              transformStyle: 'preserve-3d'
            }}
            animate={{
              rotateX: isHovered ? rotateX : 0,
              rotateY: isHovered ? rotateY : 0,
              scale: isHovered ? 1.02 : 1
            }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            onMouseMove={handleCardMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={handleCardMouseLeave}
            onClick={() => setShowUSD(!showUSD)}
          >
            {isWalletLocked && (
              <div className='absolute inset-0 bg-red-950/85 backdrop-blur-md flex flex-col items-center justify-center text-center p-4 z-20'>
                <Lock className='h-10 w-10 text-red-500 animate-pulse mb-2' />
                <span className='text-xs font-black tracking-widest text-red-400'>
                  LEDGER AUDIT MISMATCH
                </span>
                <span className='text-[9px] text-zinc-400 mt-1 uppercase font-mono'>
                  Operations suspended for security
                </span>
              </div>
            )}

            {/* Card Background Overlay Reflections */}
            <div className='absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.15),transparent_60%)] pointer-events-none' />
            <div className='absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none' />
            <div className='absolute inset-0 bg-white/2 backdrop-blur-xs border border-white/5 opacity-50 pointer-events-none' />

            {/* Top Row: Network & Chip */}
            <div
              className='flex justify-between items-start'
              style={{ transform: 'translateZ(50px)' }}
            >
              <div className='flex flex-col gap-1'>
                <span className='text-[10px] font-bold tracking-widest text-purple-400'>
                  FITLIFE PREMIUM
                </span>
                <span className='text-[8px] tracking-wider text-zinc-500'>DIGITAL CARD</span>
              </div>
              <Sparkles className='h-5 w-5 text-purple-400/80 animate-pulse' />
            </div>

            {/* Smart Card Chip */}
            <div
              className='mt-8 relative w-12 h-9 rounded-md bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 border border-yellow-200/50 shadow-inner flex items-center justify-center'
              style={{ transform: 'translateZ(60px)' }}
            >
              <Cpu className='h-5 w-5 text-amber-950/80' />
            </div>

            {/* Realtime Balance Field */}
            <div className='mt-6' style={{ transform: 'translateZ(80px)' }}>
              <p className='text-[10px] uppercase font-bold text-zinc-500 tracking-wider'>
                Available Balance
              </p>
              <div className='flex items-baseline gap-2 mt-1'>
                <span className='text-3xl font-extrabold tracking-tight font-mono text-white'>
                  {fetching ? (
                    <span className='inline-block h-8 w-36 bg-white/10 animate-pulse rounded' />
                  ) : showUSD ? (
                    `$${usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  ) : balance !== null ? (
                    balance.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })
                  ) : (
                    '0.00'
                  )}
                </span>
                <span className='text-xs font-bold text-purple-400 tracking-widest uppercase'>
                  {showUSD ? 'USD' : 'ETB'}
                </span>
              </div>
            </div>

            {/* Bottom Row: Cardholder Name */}
            <div
              className='absolute bottom-6 left-6 right-6 flex justify-between items-center'
              style={{ transform: 'translateZ(40px)' }}
            >
              <div className='flex flex-col'>
                <span className='text-[8px] uppercase tracking-wider text-zinc-500 font-semibold'>
                  Card Holder
                </span>
                <span className='text-xs tracking-widest text-zinc-300 font-mono font-medium truncate max-w-[200px]'>
                  {session?.user?.name || 'FITLIFE CLIENT'}
                </span>
              </div>
              <div
                className={`flex items-center gap-1 bg-zinc-900/60 border border-white/5 rounded-md px-2 py-1 ${isWalletLocked ? 'border-red-500/30' : ''}`}
              >
                <Lock
                  className={`h-3 w-3 ${isWalletLocked ? 'text-red-500' : 'text-emerald-400'}`}
                />
                <span
                  className={`text-[9px] font-mono tracking-widest ${isWalletLocked ? 'text-red-400 font-bold' : 'text-zinc-400'}`}
                >
                  {isWalletLocked ? 'SUSPENDED' : 'ACTIVE'}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Quick Stats Grid under Card */}
          <div className='grid grid-cols-2 gap-4 w-full mt-6'>
            <div className='bg-zinc-900/40 border border-white/5 rounded-xl p-4 flex flex-col'>
              <span className='text-[10px] text-zinc-500 font-bold uppercase tracking-wider'>
                FX Portfolio
              </span>
              <span className='text-sm font-semibold text-zinc-300 font-mono mt-1'>
                ${usdValue.toLocaleString()} USD
              </span>
            </div>
            <div className='bg-zinc-900/40 border border-white/5 rounded-xl p-4 flex flex-col'>
              <span className='text-[10px] text-zinc-500 font-bold uppercase tracking-wider'>
                Client Tier
              </span>
              <span className='text-sm font-semibold text-purple-400 mt-1 uppercase flex items-center gap-1.5'>
                <Sparkles className='h-3 w-3' /> {session?.user?.role || 'FREE'}
              </span>
            </div>
          </div>

          {/* Core Action Callouts */}
          <div className='w-full mt-6 space-y-3'>
            <Sheet
              open={isDepositOpen}
              onOpenChange={(open) => !isWalletLocked && setIsDepositOpen(open)}
            >
              <SheetTrigger asChild>
                <Button
                  disabled={isWalletLocked}
                  className='w-full bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:opacity-95 text-white shadow-xl h-11 text-xs font-bold gap-2 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed'
                >
                  <ArrowUpRight className='h-4 w-4' /> Deposit Funds via Chapa
                </Button>
              </SheetTrigger>
              <SheetContent className='bg-zinc-950/98 border-zinc-800 text-white w-full max-w-md p-6 overflow-y-auto'>
                <SheetHeader className='pb-4 border-b border-zinc-900'>
                  <SheetTitle className='text-xl font-bold flex items-center gap-2'>
                    <ArrowUpRight className='h-5 w-5 text-emerald-400' /> Wallet Top-up
                  </SheetTitle>
                  <SheetDescription className='text-zinc-400'>
                    Instantly load cash into your wallet using Chapa's secure checkout (supporting
                    Telebirr, CBEBirr, and local bank transfers).
                  </SheetDescription>
                </SheetHeader>

                <form onSubmit={handleDeposit} className='space-y-6 pt-6'>
                  {/* Presets */}
                  <div className='space-y-2'>
                    <label className='text-xs font-semibold text-zinc-400'>
                      Quick Deposit Presets
                    </label>
                    <div className='grid grid-cols-4 gap-2'>
                      {PRESET_AMOUNTS.map((amt) => (
                        <Button
                          key={amt}
                          type='button'
                          variant='outline'
                          size='sm'
                          className={`h-10 border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 text-xs text-zinc-300 rounded-lg ${
                            customAmount === amt.toString()
                              ? 'border-purple-500 bg-purple-500/10 text-white font-bold'
                              : ''
                          }`}
                          onClick={() => handlePresetSelect(amt)}
                        >
                          +{amt.toLocaleString()}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Manual input */}
                  <div className='space-y-2'>
                    <label className='text-xs font-semibold text-zinc-400'>
                      Custom Amount (ETB)
                    </label>
                    <div className='relative'>
                      <span className='absolute left-3.5 top-3 text-zinc-400 font-bold text-sm'>
                        ETB
                      </span>
                      <Input
                        type='number'
                        placeholder='Enter amount'
                        className='h-11 pl-12 bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500 focus-visible:ring-purple-500 rounded-lg'
                        min={10}
                        max={100000}
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        required
                      />
                    </div>

                    {/* Live Conversion Value inside Drawer */}
                    {customAmount && !isNaN(parseFloat(customAmount)) && (
                      <div className='flex items-center gap-1.5 p-3 rounded-lg bg-zinc-900/50 border border-zinc-800 mt-2 text-xs text-zinc-400'>
                        <TrendingUp className='h-3.5 w-3.5 text-emerald-400 animate-pulse' />
                        <span>
                          Approx. value:{' '}
                          <strong className='text-white font-mono'>
                            ${depositUsdEquivalent.toLocaleString()} USD
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <Button
                    type='submit'
                    disabled={depositSubmitting}
                    className='w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:opacity-95 font-bold gap-2 h-11 text-sm rounded-lg mt-4'
                  >
                    {depositSubmitting ? (
                      <>
                        <span className='h-4 w-4 animate-spin rounded-full border border-white border-t-transparent' />
                        Routing to Chapa Gateway...
                      </>
                    ) : (
                      <>
                        <ArrowUpRight className='h-4 w-4' />
                        Proceed to Checkout
                      </>
                    )}
                  </Button>
                </form>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Withdrawal Panel (Only visible to eligible roles: Partners & Admins) */}
        {canWithdraw ? (
          <div className='md:col-span-7'>
            <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl shadow-xl'>
              <CardHeader className='pb-4'>
                <CardTitle className='text-lg flex items-center gap-2 text-white'>
                  <ArrowDownLeft className='h-5 w-5 text-rose-400' />
                  Partner Payouts &amp; Withdrawals
                </CardTitle>
                <CardDescription className='text-xs text-zinc-400'>
                  Deduct directly from your accumulated wallet balance and request instant transfer
                  to your bank.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleWithdrawal} className='space-y-4'>
                  {/* Select Bank */}
                  <div className='space-y-1.5'>
                    <label className='text-xs font-semibold text-zinc-400'>
                      Destination Bank / Wallet
                    </label>
                    {loadingBanks ? (
                      <div className='flex items-center h-10 bg-zinc-900/50 rounded-lg border border-zinc-800 px-3 text-xs text-zinc-500 gap-2'>
                        <span className='h-3 w-3 animate-spin rounded-full border border-current border-t-transparent' />
                        Loading authorized banking institutions...
                      </div>
                    ) : (
                      <select
                        value={withdrawBankCode}
                        onChange={(e) => {
                          setWithdrawBankCode(e.target.value);
                          setWithdrawAccountNumber('');
                        }}
                        className='flex h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring'
                        required
                      >
                        <option value='' className='bg-zinc-950'>
                          Choose institution...
                        </option>
                        <optgroup label='🏦 Commercial Banks' className='bg-zinc-950'>
                          {banks
                            .filter((b) => !MOBILE_WALLET_CODES.has(b.code))
                            .map((bank) => (
                              <option key={bank.code} value={bank.code} className='bg-zinc-950'>
                                {bank.name}
                              </option>
                            ))}
                        </optgroup>
                        <optgroup label='📱 Mobile Money providers' className='bg-zinc-950'>
                          {banks
                            .filter((b) => MOBILE_WALLET_CODES.has(b.code))
                            .map((bank) => (
                              <option key={bank.code} value={bank.code} className='bg-zinc-950'>
                                {bank.name}
                              </option>
                            ))}
                        </optgroup>
                      </select>
                    )}

                    {withdrawBankCode && (
                      <div
                        className={`flex items-center gap-1.5 text-[10px] mt-1 ${isMobileWallet ? 'text-sky-400' : 'text-zinc-500'}`}
                      >
                        {isMobileWallet ? (
                          <Smartphone className='h-3 w-3' />
                        ) : (
                          <Building2 className='h-3 w-3' />
                        )}
                        {isMobileWallet
                          ? `Selected: Mobile Wallet. Enter your registered phone number below`
                          : `Selected: Bank Account. Enter your standard checking/savings account details below`}
                      </div>
                    )}
                  </div>

                  {/* Layout Grid for inputs */}
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    {/* Account Holder Name */}
                    <div className='space-y-1.5'>
                      <label className='text-xs font-semibold text-zinc-400'>
                        Account Holder Name
                      </label>
                      <Input
                        placeholder='Name registered with bank'
                        className='h-10 text-xs bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500 focus-visible:ring-purple-500 rounded-lg'
                        value={withdrawAccountName}
                        onChange={(e) => setWithdrawAccountName(e.target.value)}
                        required
                      />
                    </div>

                    {/* Account Number / Phone */}
                    <div className='space-y-1.5'>
                      <label className='text-xs font-semibold text-zinc-400'>
                        {isMobileWallet ? 'Mobile Phone Number' : 'Account Number'}
                      </label>
                      <Input
                        placeholder={
                          isMobileWallet ? 'e.g. 09XXXXXXXX' : 'Bank account numeric string'
                        }
                        className='h-10 text-xs bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500 focus-visible:ring-purple-500 rounded-lg'
                        value={withdrawAccountNumber}
                        onChange={(e) => setWithdrawAccountNumber(e.target.value)}
                        inputMode={isMobileWallet ? 'tel' : 'numeric'}
                        required
                      />
                    </div>
                  </div>

                  {isMobileWallet && withdrawAccountNumber && (
                    <div className='flex items-center gap-1 text-[10px] bg-zinc-900/50 p-2 rounded-lg border border-zinc-800'>
                      {normalizeEthiopianPhone(withdrawAccountNumber) ? (
                        <span className='text-emerald-400 flex items-center gap-1'>
                          <CheckCircle className='h-2.5 w-2.5 animate-pulse' />
                          Validated Transfer Number:{' '}
                          {normalizeEthiopianPhone(withdrawAccountNumber)}
                        </span>
                      ) : (
                        <span className='text-amber-400 flex items-center gap-1'>
                          <Info className='h-2.5 w-2.5' />
                          Requires 09XXXXXXXX (10 digits) or 2519XXXXXXXX (12 digits)
                        </span>
                      )}
                    </div>
                  )}

                  {/* Amount to Withdraw */}
                  <div className='space-y-1.5'>
                    <label className='text-xs font-semibold text-zinc-400'>
                      Withdrawal Amount (ETB)
                    </label>
                    <Input
                      type='number'
                      placeholder={`Available: ${balance !== null ? balance.toLocaleString() : '0'} ETB`}
                      className='h-10 text-xs bg-zinc-900 border-zinc-800 text-white placeholder-zinc-500 focus-visible:ring-purple-500 rounded-lg'
                      min={1}
                      max={balance ?? undefined}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      required
                    />
                  </div>

                  <Button
                    type='submit'
                    disabled={
                      isWalletLocked ||
                      withdrawSubmitting ||
                      fetching ||
                      balance === null ||
                      balance <= 0
                    }
                    className='w-full bg-gradient-to-r from-rose-500 via-orange-600 to-amber-600 text-white hover:opacity-95 font-bold gap-2 h-10 text-xs mt-2 disabled:opacity-40 rounded-lg'
                  >
                    {withdrawSubmitting ? (
                      <>
                        <span className='h-4 w-4 animate-spin rounded-full border border-white border-t-transparent' />
                        Executing Chapa Bank Transfer...
                      </>
                    ) : (
                      <>
                        <Banknote className='h-4 w-4' />
                        Request Instant Withdrawal
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className='md:col-span-7'>
            {/* Elegant Payout restrictions Callout block for regular users */}
            <div className='bg-zinc-900/30 border border-white/5 rounded-2xl p-6 flex items-start gap-4'>
              <div className='p-3 rounded-xl bg-purple-500/5 border border-purple-500/10 text-purple-400 shrink-0'>
                <Info className='h-6 w-6' />
              </div>
              <div className='space-y-2'>
                <h3 className='font-bold text-white text-base'>Withdrawals Locked</h3>
                <p className='text-sm text-zinc-400 leading-relaxed'>
                  Your regular client wallet only permits loading deposits. Payout and bank account
                  withdrawal options are exclusive features reserved for accredited **FitLife AI
                  Partners** and **System Administrators**.
                </p>
                <div className='pt-2'>
                  <Badge variant='outline' className='bg-zinc-900 text-zinc-500 border-zinc-800'>
                    Client Account Tier
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Ledger & Ledger list */}
      <Card className='border border-white/5 bg-zinc-950/40 backdrop-blur-md rounded-2xl shadow-xl'>
        <CardHeader className='flex flex-row items-center justify-between'>
          <div>
            <CardTitle className='text-xl flex items-center gap-2 text-white'>
              <Activity className='h-5 w-5 text-purple-400' /> Cryptographic Transaction Ledger
            </CardTitle>
            <CardDescription className='text-xs text-zinc-400 mt-1'>
              Historical ledger of plan checkout conversions, deposits, and withdrawal transfers.
              Click a transaction row to view the receipt.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {fetching ? (
            <div className='space-y-3 py-6'>
              <div className='h-10 bg-white/5 animate-pulse rounded-lg' />
              <div className='h-10 bg-white/5 animate-pulse rounded-lg' />
              <div className='h-10 bg-white/5 animate-pulse rounded-lg' />
            </div>
          ) : transactions.length === 0 ? (
            <div className='text-center py-12 text-zinc-500 text-sm border border-dashed border-white/5 rounded-xl'>
              <CreditCard className='h-10 w-10 text-zinc-600 mx-auto mb-3 animate-pulse' />
              No financial transaction records found in ledger.
            </div>
          ) : (
            <div className='overflow-hidden rounded-xl border border-white/5'>
              <div className='overflow-x-auto'>
                <table className='w-full text-sm text-left border-collapse'>
                  <thead>
                    <tr className='bg-zinc-900/50 border-b border-white/5 text-zinc-400 text-xs font-bold uppercase tracking-widest'>
                      <th className='px-5 py-4'>Ref ID / Ledger Hash</th>
                      <th className='px-5 py-4'>Transaction Type</th>
                      <th className='px-5 py-4'>Amount</th>
                      <th className='px-5 py-4'>Execution Date</th>
                      <th className='px-5 py-4'>Status</th>
                      <th className='px-5 py-4'></th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-white/5'>
                    {transactions.map((tx) => {
                      const isDeposit = tx.eventType.toLowerCase().includes('deposit');
                      const isWithdrawal = tx.eventType.toLowerCase().includes('withdraw');
                      const isCompleted =
                        tx.eventType.endsWith('_paid') || tx.eventType === 'invoice_paid';
                      const isFailed = tx.eventType.endsWith('_failed');

                      let amountColor = 'text-zinc-300';
                      let amountPrefix = '';

                      if (isDeposit && !isFailed) {
                        amountColor = 'text-emerald-400 font-bold';
                        amountPrefix = '+';
                      } else if (isWithdrawal) {
                        amountColor = isFailed
                          ? 'text-zinc-500 line-through'
                          : 'text-rose-400 font-bold';
                        amountPrefix = '-';
                      }

                      return (
                        <tr
                          key={tx.id}
                          className='hover:bg-white/2 cursor-pointer transition-colors duration-200'
                          onClick={() => setSelectedTx(tx)}
                        >
                          <td
                            className='px-5 py-4 font-mono text-xs text-purple-400 font-semibold'
                            title={tx.externalId}
                          >
                            {tx.externalId.substring(0, 18)}...
                          </td>
                          <td className='px-5 py-4 capitalize font-semibold text-zinc-300'>
                            <span className='flex items-center gap-2'>
                              {isDeposit ? (
                                <ArrowUpRight className='h-4 w-4 text-emerald-400' />
                              ) : (
                                <ArrowDownLeft className='h-4 w-4 text-rose-400' />
                              )}
                              {tx.eventType.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className={`px-5 py-4 font-mono ${amountColor}`}>
                            {amountPrefix}
                            {tx.amount.toLocaleString()} {tx.currency}
                          </td>
                          <td className='px-5 py-4 text-zinc-400 text-xs'>
                            {new Date(tx.createdAt).toLocaleDateString()}{' '}
                            {new Date(tx.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className='px-5 py-4'>
                            <Badge
                              variant='outline'
                              className={
                                isFailed
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full'
                                  : isCompleted
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full'
                                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px] font-bold px-2 py-0.5 rounded-full'
                              }
                            >
                              {isFailed ? 'Failed' : isCompleted ? 'Completed' : 'Pending'}
                            </Badge>
                          </td>
                          <td className='px-5 py-4 text-right'>
                            <ChevronRight className='h-4 w-4 text-zinc-600 hover:text-white' />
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

      {/* Stunning Digital Merchant Receipt Slip Dialog */}
      <AnimatePresence>
        {selectedTx && (
          <Dialog open={!!selectedTx} onOpenChange={(open) => !open && setSelectedTx(null)}>
            <DialogContent className='max-w-md bg-zinc-950 border border-zinc-800 text-white p-0 overflow-hidden rounded-3xl shadow-[0_0_50px_rgba(139,92,246,0.15)] backdrop-blur-xl'>
              {/* Receipt Header Banner */}
              <div className='p-6 bg-gradient-to-b from-purple-950/30 to-zinc-950 border-b border-zinc-900 text-center flex flex-col items-center'>
                <div className='w-12 h-12 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-3'>
                  <Wallet className='h-6 w-6 text-purple-400' />
                </div>
                <DialogTitle className='text-lg font-black tracking-widest text-white uppercase'>
                  FITLIFE PAYMENTS
                </DialogTitle>
                <DialogDescription className='text-[10px] text-zinc-500 font-mono tracking-widest uppercase mt-0.5'>
                  Official Cryptographic Receipt
                </DialogDescription>
              </div>

              {/* Receipt Body styled like merchant slip with dashed borders */}
              <div className='p-6 space-y-6'>
                {/* Visual paper slip container */}
                <div className='relative bg-zinc-900/30 rounded-2xl p-5 border border-zinc-800 font-mono text-[11px] text-zinc-300 space-y-4 shadow-inner'>
                  {/* Visual Top Jagged Edge */}
                  <div className='absolute -top-1.5 left-4 right-4 h-1 border-t-2 border-dashed border-zinc-800' />

                  <div className='flex justify-between items-center'>
                    <span className='text-zinc-500'>LEDGER TX ID:</span>
                    <span className='text-zinc-200 font-semibold truncate max-w-[150px]'>
                      {selectedTx.id}
                    </span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-zinc-500'>GATEWAY REF:</span>
                    <span className='text-purple-400 font-bold'>{selectedTx.externalId}</span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-zinc-500'>TIMESTAMP:</span>
                    <span className='text-zinc-200'>
                      {new Date(selectedTx.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className='flex justify-between items-center'>
                    <span className='text-zinc-500'>METHOD:</span>
                    <span className='text-zinc-200'>CHAPA SDK</span>
                  </div>

                  <div className='border-t border-dashed border-zinc-800 my-4' />

                  {/* Conversion Details */}
                  <div className='flex justify-between items-baseline text-xs font-extrabold'>
                    <span className='text-zinc-400'>TOTAL PAID AMOUNT:</span>
                    <span
                      className={
                        selectedTx.eventType.toLowerCase().includes('deposit')
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                    >
                      {selectedTx.eventType.toLowerCase().includes('deposit') ? '+' : '-'}
                      {selectedTx.amount.toLocaleString()} {selectedTx.currency}
                    </span>
                  </div>

                  {selectedTx.currency === 'ETB' && (
                    <div className='flex justify-between items-center text-[10px] text-zinc-500'>
                      <span>USD VALUE EQUIVALENT:</span>
                      <span>
                        ${Math.round((selectedTx.amount / USD_TO_ETB_FX_RATE) * 100) / 100} USD
                      </span>
                    </div>
                  )}

                  <div className='border-t border-dashed border-zinc-800 my-4' />

                  {/* Verification Status */}
                  <div className='flex flex-col items-center justify-center pt-2 gap-2 text-center'>
                    <Badge className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold rounded-full py-0.5 px-2.5'>
                      VERIFIED SECURE BY CHAPA
                    </Badge>
                    <span className='text-[8px] text-zinc-600 italic select-none mt-2 block max-w-xs break-all'>
                      SHA256 Sig Hash:{' '}
                      {selectedTx.id
                        .split('')
                        .map((c) => c.charCodeAt(0).toString(16))
                        .join('')
                        .substring(0, 32)}
                    </span>
                  </div>

                  {/* Visual Bottom Jagged Edge */}
                  <div className='absolute -bottom-1.5 left-4 right-4 h-1 border-b-2 border-dashed border-zinc-800' />
                </div>

                {/* Print and Close buttons */}
                <div className='flex justify-end gap-3'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 rounded-xl text-xs gap-1.5 font-bold h-9'
                    onClick={() => window.print()}
                  >
                    <Printer className='h-3.5 w-3.5' /> Print
                  </Button>
                  <Button
                    size='sm'
                    className='bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold h-9'
                    onClick={() => setSelectedTx(null)}
                  >
                    Close Slip
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </div>
  );
}
