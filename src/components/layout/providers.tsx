'use client';
import { SessionProvider } from 'next-auth/react';
import React from 'react';
import { ActiveThemeProvider } from '../themes/active-theme';
import QueryProvider from './query-provider';
import SentryUserTracker from './sentry-user-tracker';

export default function Providers({
  activeThemeValue,
  children
}: {
  activeThemeValue: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <ActiveThemeProvider initialTheme={activeThemeValue}>
        <SessionProvider>
          <SentryUserTracker />
          <QueryProvider>{children}</QueryProvider>
        </SessionProvider>
      </ActiveThemeProvider>
    </>
  );
}
