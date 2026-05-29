import Stripe from 'stripe';

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    const key = process.env.STRIPE_SECRET_KEY || 'sk_test_mock';
    stripeInstance = new Stripe(key, {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      apiVersion: '2024-04-10' as any,
      typescript: true
    });
  }
  return stripeInstance;
}

export const STRIPE_PLANS = {
  ESSENTIAL: {
    priceId: process.env.STRIPE_PRICE_ESSENTIAL ?? '',
    name: 'Essential',
    price: 14,
    features: ['7-day AI meal plan', 'Basic workout tracking', 'Coach messages']
  },
  PRO: {
    priceId: process.env.STRIPE_PRICE_PRO ?? '',
    name: 'Pro',
    price: 29,
    features: [
      'Everything in Essential',
      '4-week training program',
      'Progress analytics',
      'Priority support'
    ]
  },
  ELITE: {
    priceId: process.env.STRIPE_PRICE_ELITE ?? '',
    name: 'Elite',
    price: 59,
    features: [
      'Everything in Pro',
      '1-on-1 AI coach chat',
      'Custom meal planning',
      'Partner discounts',
      'Early features'
    ]
  }
} as const;

export type StripePlan = keyof typeof STRIPE_PLANS;
