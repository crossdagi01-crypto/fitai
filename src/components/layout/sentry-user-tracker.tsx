'use client';

import { useSession } from '@/hooks/use-session';
import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

export function SentryUserTracker() {
  const { data: session } = useSession();

  useEffect(() => {
    if (session?.user) {
      // Configure Sentry client user metadata
      Sentry.setUser({
        id: session.user.id,
        email: session.user.email ?? undefined,
        username: session.user.name ?? undefined
      });

      // Inject custom tags for richer telemetry
      Sentry.setTag('user_role', (session.user as any).role || 'CLIENT');

      if ((session.user as any).plan) {
        Sentry.setTag('user_plan', (session.user as any).plan);
      }
    } else {
      // Clear Sentry context on logouts
      Sentry.setUser(null);
    }
  }, [session]);

  return null;
}
export default SentryUserTracker;
