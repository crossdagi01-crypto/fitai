'use client';

import { useUser, useClerk } from '@clerk/nextjs';
import { useEffect, useState } from 'react';

export function useSession() {
  const { user, isLoaded } = useUser();
  const { signOut: clerkSignOut } = useClerk();
  const [localUser, setLocalUser] = useState<any>(null);
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading');

  useEffect(() => {
    if (!isLoaded) {
      setStatus('loading');
      return;
    }

    if (!user) {
      setStatus('unauthenticated');
      setLocalUser(null);
      return;
    }

    // Call local endpoint to get role, plan, and local DB ID matching this Clerk user
    fetch('/api/auth/session')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('application/json')) {
          // Not a JSON response (e.g. redirect HTML, auth error page, or DB outage fallback).
          // Fail open with Clerk-backed session data so the UI doesn't crash.
          throw new Error('Session endpoint did not return JSON');
        }
        return res.json();
      })
      .then((data) => {
        if (data?.user) {
          setLocalUser(data.user);
          setStatus('authenticated');
        } else {
          // Fallback if local record is missing / api failed
          setLocalUser({
            id: `clerk_${user.id}`,
            email: user.primaryEmailAddress?.emailAddress ?? '',
            name: user.fullName ?? user.username ?? 'User',
            image: user.imageUrl,
            role: 'CLIENT',
            plan: 'FREE'
          });
          setStatus('authenticated');
        }
      })
      .catch(() => {
        // Fallback on offline/database errors
        setLocalUser({
          id: `clerk_${user.id}`,
          email: user.primaryEmailAddress?.emailAddress ?? '',
          name: user.fullName ?? user.username ?? 'User',
          image: user.imageUrl,
          role: 'CLIENT',
          plan: 'FREE'
        });
        setStatus('authenticated');
      });
  }, [user, isLoaded]);

  const signOut = async (options?: { callbackUrl?: string }) => {
    const redirectUrl = options?.callbackUrl || '/auth/sign-in';
    await clerkSignOut({ redirectUrl });
  };

  return {
    data: localUser ? { user: localUser } : null,
    status,
    signOut
  };
}
