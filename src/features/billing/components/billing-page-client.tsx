'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Smartphone,
  CreditCard,
  Building2,
  Wallet,
  HelpCircle,
  X
} from 'lucide-react';
import { CustomIcons } from '@/components/custom-icons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PLAN_PRICING, type SubscriptionPlanKey } from '@/lib/pricing';
import { toast } from 'sonner';

interface Plan {
  key: string;
  name: string;
  price: number;
  etbPrice: number;
  features: string[];
}

interface Props {
  currentPlan: string;
  plans: Plan[];
}

const PLAN_STYLES: Record<string, { gradient: string; badge: string; popular?: boolean }> = {
  ESSENTIAL: {
    gradient: 'from-blue-500/10 to-blue-600/5',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30'
  },
  PRO: {
    gradient: 'from-[#7B5EA7]/10 to-[#4F8EF7]/5',
    badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30',
    popular: true
  },
  ELITE: {
    gradient: 'from-amber-500/10 to-orange-600/5',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30'
  }
};

const PAYMENT_METHODS = [
  {
    name: 'Telebirr',
    icon: Smartphone,
    description: "Ethiopia's leading mobile money",
    color: 'text-blue-500',
    bg: 'bg-blue-500/10'
  },
  {
    name: 'CBE Birr',
    icon: Building2,
    description: 'Commercial Bank of Ethiopia',
    color: 'text-green-500',
    bg: 'bg-green-500/10'
  },
  {
    name: 'Visa / Mastercard',
    icon: CreditCard,
    description: 'International cards accepted',
    color: 'text-purple-500',
    bg: 'bg-purple-500/10'
  },
  {
    name: 'Amole',
    icon: Wallet,
    description: 'Dashen Bank digital wallet',
    color: 'text-amber-500',
    bg: 'bg-amber-500/10'
  }
];

const PLAN_COMPARISON = [
  { feature: 'AI Meal Plans', FREE: false, ESSENTIAL: true, PRO: true, ELITE: true },
  { feature: 'Training Programs', FREE: false, ESSENTIAL: true, PRO: true, ELITE: true },
  {
    feature: 'AI Coach Chat',
    FREE: false,
    ESSENTIAL: '50 msgs/mo',
    PRO: 'Unlimited',
    ELITE: 'Unlimited'
  },
  { feature: 'Progress Tracking', FREE: true, ESSENTIAL: true, PRO: true, ELITE: true },
  { feature: 'Barcode Scanner', FREE: false, ESSENTIAL: false, PRO: true, ELITE: true },
  { feature: 'Carb Cycling', FREE: false, ESSENTIAL: false, PRO: true, ELITE: true },
  { feature: 'Injury Prevention', FREE: false, ESSENTIAL: false, PRO: true, ELITE: true },
  { feature: 'Priority Support', FREE: false, ESSENTIAL: false, PRO: false, ELITE: true },
  { feature: 'Custom Macros', FREE: false, ESSENTIAL: false, PRO: false, ELITE: true }
];

const FAQ_ITEMS = [
  {
    q: 'Can I cancel my subscription anytime?',
    a: "Yes, you can cancel at any time. Your plan will remain active until the end of the billing period, and you won't be charged again."
  },
  {
    q: 'What payment methods are accepted?',
    a: 'We accept Telebirr, CBE Birr, Amole, and international Visa/Mastercard through our secure Chapa payment gateway.'
  },
  {
    q: 'Is my payment information secure?',
    a: 'Absolutely. All payments are processed by Chapa, a PCI-DSS compliant payment processor. We never store your card details.'
  },
  {
    q: 'Can I upgrade or downgrade my plan?',
    a: 'Yes, you can upgrade at any time and the new plan takes effect immediately. Downgrades take effect at the next billing cycle.'
  }
];

export function BillingPageClient({ currentPlan, plans }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const success = searchParams.get('success');
  const canceled = searchParams.get('canceled');
  const upgradedPlan = searchParams.get('plan');

  useEffect(() => {
    const txRef = searchParams.get('tx_ref');
    if (success && txRef) {
      toast.info('Verifying plan upgrade status...');
      fetch(`/api/billing/chapa-verify?tx_ref=${txRef}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            toast.success(`Successfully upgraded to ${upgradedPlan}!`);
            router.refresh();
          } else {
            toast.error(data.error || 'Failed to verify transaction status');
          }
        })
        .catch((err) => {
          console.error(err);
          toast.error('Connection error verifying transaction');
        });
    }
  }, [success, upgradedPlan, searchParams, router]);

  async function handleCheckout(planKey: string) {
    setLoading(planKey);
    try {
      const res = await fetch('/api/billing/chapa-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planKey })
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error(data.error || 'Failed to initialize checkout. Please try again.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error. Please check your connection and try again.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className='space-y-6'>
      <div>
        <h1 className='text-2xl font-bold'>Billing &amp; Subscription</h1>
        <p className='text-sm text-muted-foreground mt-1'>
          Current plan: <span className='font-semibold text-foreground'>{currentPlan}</span>
        </p>
      </div>

      {/* Success / canceled banners */}
      {success && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className='rounded-xl bg-green-50 border border-green-200 p-4 dark:bg-green-950/20 dark:border-green-900/30'
        >
          <p className='font-semibold text-green-700 dark:text-green-300 flex items-center gap-1.5'>
            <CustomIcons.SuccessBurst size={18} /> Welcome to {upgradedPlan}! Your plan has been
            upgraded.
          </p>
        </motion.div>
      )}
      {canceled && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className='rounded-xl bg-amber-50 border border-amber-200 p-4 dark:bg-amber-950/20 dark:border-amber-900/30'
        >
          <p className='text-amber-700 dark:text-amber-300'>
            Checkout was canceled. Your plan was not changed.
          </p>
        </motion.div>
      )}

      {/* FREE plan status */}
      {currentPlan === 'FREE' && (
        <Card className='border-dashed'>
          <CardContent className='flex items-center justify-between p-4'>
            <div>
              <p className='font-semibold'>Free Plan</p>
              <p className='text-xs text-muted-foreground mt-0.5'>
                Limited features · No credit card required
              </p>
            </div>
            <Badge variant='secondary'>Current</Badge>
          </CardContent>
        </Card>
      )}

      {/* Pricing cards */}
      <div className='grid gap-4 sm:grid-cols-3'>
        {plans.map((plan, i) => {
          const style = PLAN_STYLES[plan.key] ?? {
            gradient: 'from-muted/20 to-transparent',
            badge: 'bg-muted'
          };
          const isCurrent = currentPlan === plan.key;
          const planDetails = PLAN_PRICING[plan.key as SubscriptionPlanKey];

          return (
            <motion.div
              key={plan.key}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card
                className={`relative bg-gradient-to-br ${style.gradient} ${style.popular ? 'ring-2 ring-[#7B5EA7] shadow-lg shadow-[#7B5EA7]/10' : ''} h-full`}
              >
                {style.popular && (
                  <div className='absolute -top-3 left-1/2 -translate-x-1/2'>
                    <Badge className='bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white px-3 shadow'>
                      Most Popular
                    </Badge>
                  </div>
                )}
                <CardContent className='p-5 flex flex-col h-full'>
                  <div className='mb-4'>
                    <Badge className={style.badge}>{plan.name}</Badge>
                    <div className='mt-3 flex flex-col gap-0.5'>
                      <div className='flex items-baseline gap-1'>
                        <span className='text-3xl font-bold'>
                          {planDetails?.etbPrice ?? plan.etbPrice}
                        </span>
                        <span className='text-muted-foreground text-sm'>ETB/mo</span>
                      </div>
                      {planDetails && (
                        <div className='text-xs text-muted-foreground'>
                          ≈ ${planDetails.usdPrice} USD /mo
                        </div>
                      )}
                    </div>
                  </div>

                  <ul className='flex-1 space-y-2.5 mb-5'>
                    {plan.features.map((feature) => (
                      <li key={feature} className='flex items-start gap-2 text-sm'>
                        <CheckCircle2 size={14} className='mt-0.5 text-[#4F8EF7] flex-shrink-0' />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {isCurrent ? (
                    <Button variant='outline' disabled className='w-full'>
                      Current Plan
                    </Button>
                  ) : (
                    <Button
                      className='w-full bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
                      onClick={() => handleCheckout(plan.key)}
                      disabled={loading !== null}
                    >
                      {loading === plan.key ? (
                        <>
                          <span className='mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent inline-block' />
                          Loading...
                        </>
                      ) : (
                        `Upgrade to ${plan.name}`
                      )}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Footer note */}
      <p className='text-center text-xs text-muted-foreground'>
        Cancel anytime · Secure checkout via Chapa · Pay with Telebirr, CBE Birr, or any local bank
      </p>

      {/* Payment Methods */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card>
          <CardHeader className='pb-3'>
            <CardTitle className='text-base flex items-center gap-2'>
              <CreditCard size={16} className='text-[#4F8EF7]' />
              Accepted Payment Methods
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
              {PAYMENT_METHODS.map(({ name, icon: Icon, description, color, bg }) => (
                <div
                  key={name}
                  className='flex flex-col items-center gap-2 rounded-xl border p-4 text-center hover:bg-muted/30 transition-colors'
                >
                  <div className={`w-10 h-10 rounded-full ${bg} flex items-center justify-center`}>
                    <Icon size={18} className={color} />
                  </div>
                  <div>
                    <p className='font-medium text-sm'>{name}</p>
                    <p className='text-xs text-muted-foreground'>{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Plan Comparison Table */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        <Card>
          <CardHeader className='pb-3'>
            <CardTitle className='text-base'>Plan Comparison</CardTitle>
          </CardHeader>
          <CardContent className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='border-b'>
                  <th className='text-left py-2 pr-4 font-medium text-muted-foreground'>Feature</th>
                  <th className='text-center py-2 px-2 font-medium'>Free</th>
                  <th className='text-center py-2 px-2 font-medium text-blue-600'>Essential</th>
                  <th className='text-center py-2 px-2 font-medium text-purple-600'>Pro</th>
                  <th className='text-center py-2 px-2 font-medium text-amber-600'>Elite</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_COMPARISON.map(({ feature, FREE, ESSENTIAL, PRO, ELITE }, i) => (
                  <tr key={feature} className={i % 2 === 0 ? 'bg-muted/20' : ''}>
                    <td className='py-2.5 pr-4 text-muted-foreground'>{feature}</td>
                    {[FREE, ESSENTIAL, PRO, ELITE].map((val, j) => (
                      <td key={j} className='text-center py-2.5 px-2'>
                        {val === true ? (
                          <CheckCircle2 size={14} className='mx-auto text-green-500' />
                        ) : val === false ? (
                          <X size={14} className='mx-auto text-muted-foreground/40' />
                        ) : (
                          <span className='text-xs font-medium'>{val}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </motion.div>

      {/* FAQ */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader className='pb-3'>
            <CardTitle className='text-base flex items-center gap-2'>
              <HelpCircle size={16} className='text-[#7B5EA7]' />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-2'>
            {FAQ_ITEMS.map((item, i) => (
              <div key={i} className='rounded-lg border overflow-hidden'>
                <button
                  className='w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors'
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className='font-medium text-sm pr-4'>{item.q}</span>
                  {openFaq === i ? (
                    <ChevronUp size={16} className='text-muted-foreground flex-shrink-0' />
                  ) : (
                    <ChevronDown size={16} className='text-muted-foreground flex-shrink-0' />
                  )}
                </button>
                <AnimatePresence>
                  {openFaq === i && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className='overflow-hidden'
                    >
                      <p className='px-4 pb-4 text-sm text-muted-foreground border-t pt-3 bg-muted/20'>
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
