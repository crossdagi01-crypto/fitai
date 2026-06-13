import React from 'react';

export default function LoadingContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex flex-1 flex-col px-4 pt-4 pb-20 md:px-6 md:pt-6 md:pb-6 w-full relative animate-page-enter'>
      {/* Soft luxury background glow */}
      <div className='absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none' />
      <div className='absolute bottom-0 left-0 w-80 h-80 bg-purple-500/5 rounded-full blur-3xl pointer-events-none' />
      <div className='flex-1 flex flex-col min-h-0 w-full'>{children}</div>
    </div>
  );
}
