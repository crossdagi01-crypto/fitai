export interface PlanDetails {
  name: string;
  usdPrice: number;
  etbPrice: number;
  features: string[];
}

export const PLAN_PRICING: Record<'ESSENTIAL' | 'PRO' | 'ELITE', PlanDetails> = {
  ESSENTIAL: {
    name: 'Essential',
    usdPrice: 14.0,
    etbPrice: 500.0,
    features: ['7-day AI meal plan', 'Basic workout tracking', 'Coach messages']
  },
  PRO: {
    name: 'Pro',
    usdPrice: 29.0,
    etbPrice: 1000.0,
    features: [
      'Everything in Essential',
      '4-week training program',
      'Progress analytics',
      'Priority support'
    ]
  },
  ELITE: {
    name: 'Elite',
    usdPrice: 59.0,
    etbPrice: 2000.0,
    features: [
      'Everything in Pro',
      '1-on-1 AI coach chat',
      'Custom meal planning',
      'Partner discounts',
      'Early features'
    ]
  }
};

export type SubscriptionPlanKey = keyof typeof PLAN_PRICING;

// Fixed conversion rate (USD to ETB)
export const USD_TO_ETB_FX_RATE = 115.0;
