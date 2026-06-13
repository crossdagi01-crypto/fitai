import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import HeroLanding from './hero-landing/page';

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) {
    redirect('/dashboard/overview');
  }

  return <HeroLanding />;
}
