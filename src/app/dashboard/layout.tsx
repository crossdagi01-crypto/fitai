import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { BottomNav } from '@/components/layout/bottom-nav';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { ImpersonationBanner } from '@/components/layout/impersonation-banner';

export const metadata: Metadata = {
  title: 'FitLife AI — Interactive Dashboard',
  description: 'Your premium AI health & fitness training and diet portal',
  robots: {
    index: false,
    follow: false
  }
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Persisting the sidebar state in the cookie.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';
  const session = await auth();

  let resolvedRole = session?.user?.role;
  if (session?.user?.id && resolvedRole !== 'PARTNER' && resolvedRole !== 'ADMIN') {
    const partner = await dbSafe(
      () =>
        prisma.partner.findUnique({
          where: { userId: session!.user.id },
          select: { id: true }
        }),
      null,
      'layout/partner'
    );
    if (partner) {
      resolvedRole = 'PARTNER';
    }
  }

  return (
    <KBar>
      {(session as any)?.isImpersonating && (
        <ImpersonationBanner userEmail={session?.user?.email ?? ''} />
      )}
      <SidebarProvider defaultOpen={defaultOpen}>
        <AppSidebar defaultRole={resolvedRole} />
        <SidebarInset>
          <Header />
          <InfobarProvider defaultOpen={false}>
            <div className='flex-1 min-w-0 pb-16 md:pb-0'>{children}</div>
            <InfoSidebar side='right' />
          </InfobarProvider>
          <BottomNav />
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}
