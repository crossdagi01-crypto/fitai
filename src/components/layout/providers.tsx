'use client';
import { SessionProvider } from 'next-auth/react';
import React from 'react';
import { ActiveThemeProvider } from '../themes/active-theme';
import QueryProvider from './query-provider';
import SentryUserTracker from './sentry-user-tracker';

export default function Providers({
  activeThemeValue,
  session,
  children
}: {
  activeThemeValue: string;
  session: any;
  children: React.ReactNode;
}) {
  return (
    <>
      <ActiveThemeProvider initialTheme={activeThemeValue}>
        <SessionProvider session={session}>
          <SentryUserTracker />
          <QueryProvider>{children}</QueryProvider>
        </SessionProvider>
      </ActiveThemeProvider>
    </>
  );
}
