import OnboardingWizard from '@/features/onboarding/components/onboarding-wizard';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Setup Your Profile — FitLife AI',
  description:
    'Complete your fitness profile to get your personalized AI meal plan and training program.'
};

export default function OnboardingPage() {
  return <OnboardingWizard />;
}
