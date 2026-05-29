'use client';

import React from 'react';
import { Heading } from '../ui/heading';
import type { InfobarContent } from '@/components/ui/infobar';
import { motion, AnimatePresence } from 'framer-motion';

function PageSkeleton() {
  return (
    <div className='flex flex-1 flex-col gap-6 p-4 md:p-6 pb-20 md:pb-6 animate-pulse'>
      <div className='flex items-center justify-between'>
        <div className='space-y-2'>
          <div className='bg-muted h-9 w-48 rounded-lg' />
          <div className='bg-muted h-4 w-96 rounded-lg' />
        </div>
      </div>
      <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
        <div className='bg-muted h-32 rounded-2xl border border-border/40' />
        <div className='bg-muted h-32 rounded-2xl border border-border/40' />
        <div className='bg-muted h-32 rounded-2xl border border-border/40' />
      </div>
      <div className='bg-muted h-64 w-full rounded-2xl border border-border/40' />
    </div>
  );
}

export default function PageContainer({
  children,
  isLoading = false,
  access = true,
  accessFallback,
  pageTitle,
  pageDescription,
  infoContent,
  pageHeaderAction
}: {
  children: React.ReactNode;
  isLoading?: boolean;
  access?: boolean;
  accessFallback?: React.ReactNode;
  pageTitle?: string;
  pageDescription?: string;
  infoContent?: InfobarContent;
  pageHeaderAction?: React.ReactNode;
}) {
  if (!access) {
    return (
      <div className='flex min-h-[50vh] flex-1 items-center justify-center p-6 pb-20 md:pb-6'>
        {accessFallback ?? (
          <div className='rounded-2xl border border-border/40 bg-card/60 p-8 text-center backdrop-blur-sm shadow-sm max-w-md w-full'>
            <div className='text-muted-foreground text-lg font-medium'>Access Restricted</div>
            <p className='text-muted-foreground/80 mt-2 text-sm'>
              You do not have access to this page. Please contact your administrator if you believe
              this is an error.
            </p>
          </div>
        )}
      </div>
    );
  }

  const hasHeader = pageTitle || pageHeaderAction;

  return (
    <AnimatePresence mode='wait'>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className='flex flex-1 flex-col px-4 pt-4 pb-20 md:px-6 md:pt-6 md:pb-6 w-full'
      >
        {hasHeader && (
          <div className='mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/10 pb-4'>
            <Heading
              title={pageTitle ?? ''}
              description={pageDescription ?? ''}
              infoContent={infoContent}
            />
            {pageHeaderAction && (
              <div className='shrink-0 self-start sm:self-center'>{pageHeaderAction}</div>
            )}
          </div>
        )}
        <div className='flex-1 flex flex-col min-h-0 w-full'>
          {isLoading ? <PageSkeleton /> : children}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
