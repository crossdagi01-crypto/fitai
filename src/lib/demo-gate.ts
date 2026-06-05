/**
 * Demo Route Gate
 *
 * Call `requireDevEnv()` at the top of any demo/template page
 * that should not be accessible in production.
 *
 * In production:  triggers a 404 (Next.js notFound())
 * In development: does nothing — page renders normally
 *
 * Usage (Server Component page):
 *   import { requireDevEnv } from '@/lib/demo-gate';
 *   export default async function Page() {
 *     requireDevEnv();
 *     // ... page content
 *   }
 */

import { notFound } from 'next/navigation';

export function requireDevEnv(): void {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }
}
