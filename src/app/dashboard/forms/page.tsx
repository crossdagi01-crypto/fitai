import { redirect } from 'next/navigation';
import { requireDevEnv } from '@/lib/demo-gate';

export default function Page() {
  requireDevEnv();
  redirect('/dashboard/forms/basic');
}
