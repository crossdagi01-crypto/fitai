'use client';
import React from 'react';
import { ActiveThemeProvider } from '../themes/active-theme';
import QueryProvider from './query-provider';
import SentryUserTracker from './sentry-user-tracker';
import { I18nProvider } from '@/components/providers/i18n-provider';

export default function Providers({
  activeThemeValue,
  locale,
  messages,
  children
}: {
  activeThemeValue: string;
  locale: string;
  messages: Record<string, any>;
  children: React.ReactNode;
}) {
  return (
    <>
      <ActiveThemeProvider initialTheme={activeThemeValue}>
        <SentryUserTracker />
        <I18nProvider locale={locale} messages={messages}>
          <QueryProvider>{children}</QueryProvider>
        </I18nProvider>
      </ActiveThemeProvider>
    </>
  );
}
