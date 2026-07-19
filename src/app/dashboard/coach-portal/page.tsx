import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { dbSafe } from '@/lib/db-safe';
import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import CoachPortalClient from '@/features/coach/components/coach-portal-client';
import CoachApplyClient from '@/features/coach/components/coach-apply-client';

export const metadata = {
  title: 'Coach Dashboard — FitLife AI',
  description: 'Manage your clients, customize plans, and view payouts'
};

export default async function CoachPortalPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/auth/sign-in');

  const role = session.user.role;

  // Fetch coach profile to check approval status
  const coachProfile = await dbSafe(
    () => prisma.coachProfile.findUnique({ where: { userId: session.user.id } }),
    null
  );

  // If role is not COACH or ADMIN, check application status
  if (role !== 'COACH' && role !== 'ADMIN') {
    return (
      <PageContainer pageTitle='Become a Coach'>
        <CoachApplyClient
          initialProfile={coachProfile ? JSON.parse(JSON.stringify(coachProfile)) : null}
        />
      </PageContainer>
    );
  }

  // Ensure coach profile exists (lazy upsert for existing COACH users)
  const finalProfile =
    coachProfile ||
    (await dbSafe(
      () =>
        prisma.coachProfile.create({
          data: {
            userId: session.user.id,
            status: 'APPROVED',
            commissionRate: 0.8
          }
        }),
      null
    ));

  // Fetch client assignments
  const clients = await dbSafe(
    () =>
      prisma.coachAssignment.findMany({
        where: { coachId: session.user.id },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
              profile: true,
              progressLogs: {
                orderBy: { loggedAt: 'desc' },
                take: 3
              }
            }
          }
        }
      }),
    []
  );

  // Format assignments list
  const formattedClients = clients.map((c) => ({
    id: c.user.id,
    name: c.user.name || 'Anonymous Client',
    email: c.user.email,
    image: c.user.image || null,
    profile: c.user.profile || null,
    recentLogs: c.user.progressLogs || []
  }));

  // Fetch wallet earnings
  const trainerUser = await dbSafe(
    () =>
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { walletBalance: true, walletBalanceCents: true }
      }),
    null
  );

  return (
    <PageContainer pageTitle='Trainer Dashboard'>
      <CoachPortalClient
        initialClients={formattedClients}
        coachProfile={finalProfile ? JSON.parse(JSON.stringify(finalProfile)) : null}
        walletBalance={trainerUser?.walletBalance || 0}
      />
    </PageContainer>
  );
}
