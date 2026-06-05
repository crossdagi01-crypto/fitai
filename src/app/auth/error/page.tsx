import { Suspense, use } from 'react';
import Link from 'next/link';

function ErrorContent({
  searchParamsPromise
}: {
  searchParamsPromise: Promise<{ error?: string }>;
}) {
  const searchParams = use(searchParamsPromise);
  const error = searchParams.error;
  let errorMessage = 'An unknown error occurred.';

  if (error === 'Configuration') {
    errorMessage =
      'There is a problem with the server configuration. Please try again later or contact support.';
  } else if (error === 'AccessDenied') {
    errorMessage = 'You do not have permission to sign in.';
  } else if (error === 'Verification') {
    errorMessage =
      'The sign in link is no longer valid. It may have been used already or it may have expired.';
  }

  return (
    <div className='min-h-screen bg-[#0A0A0F] flex flex-col justify-center items-center p-4'>
      <div className='max-w-md w-full bg-[#111118] border border-[#2A2A40] rounded-2xl p-8 text-center shadow-2xl'>
        <h1 className='text-3xl font-bold text-white mb-4'>Authentication Error</h1>
        <p className='text-[#9090A8] mb-8 text-lg'>{errorMessage}</p>
        <Link
          href='/auth/sign-in'
          className='inline-flex items-center justify-center px-6 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F0C842] text-black font-semibold hover:opacity-90 transition-opacity'
        >
          Return to Sign In
        </Link>
      </div>
    </div>
  );
}

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function AuthErrorPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-[#0A0A0F] flex flex-col justify-center items-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#D4AF37]'></div>
        </div>
      }
    >
      <ErrorContent searchParamsPromise={searchParams as any} />
    </Suspense>
  );
}
