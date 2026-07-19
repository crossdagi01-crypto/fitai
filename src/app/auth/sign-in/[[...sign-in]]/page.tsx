import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className='flex min-h-screen items-center justify-center bg-[#0A0A0F]'>
      <SignIn
        appearance={{
          elements: {
            card: 'bg-[#0E0E16]/95 border border-white/10 backdrop-blur-2xl shadow-2xl rounded-3xl',
            headerTitle: 'text-white font-black',
            headerSubtitle: 'text-muted-foreground',
            socialButtonsBlockButton:
              'bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white rounded-2xl',
            socialButtonsBlockButtonText: 'text-white font-bold',
            formButtonPrimary:
              'bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] hover:opacity-90 text-white rounded-2xl font-bold',
            formFieldLabel: 'text-white/80',
            formFieldInput:
              'bg-white/5 border border-white/10 text-white rounded-2xl focus:border-white/20',
            footerActionText: 'text-muted-foreground',
            footerActionLink: 'text-[#4F8EF7] hover:text-[#7B5EA7] font-bold'
          }
        }}
        routing='path'
        path='/auth/sign-in'
        signUpUrl='/auth/sign-up'
        fallbackRedirectUrl='/dashboard/overview'
      />
    </div>
  );
}
