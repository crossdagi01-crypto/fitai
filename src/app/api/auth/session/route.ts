import { NextResponse } from 'next/server';
import { auth as clerkAuth, currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const sessionAuth = await clerkAuth();
    if (!sessionAuth.userId) {
      return NextResponse.json({ user: null });
    }

    const clerkUser = await currentUser();
    if (!clerkUser) {
      return NextResponse.json({ user: null });
    }

    const email = clerkUser.emailAddresses[0]?.emailAddress;
    if (!email) {
      return NextResponse.json({ user: null });
    }

    // Lookup local database user by email
    let localUser = await prisma.user.findUnique({
      where: { email, deletedAt: null }
    });

    if (!localUser) {
      // Dynamic auto-provisioning of local user record on first login
      localUser = await prisma.user.create({
        data: {
          email,
          name: `${clerkUser.firstName ?? ''} ${clerkUser.lastName ?? ''}`.trim() || 'User',
          image: clerkUser.imageUrl,
          role: 'CLIENT',
          plan: 'FREE'
        }
      });
      logger.info('Clerk: Dynamically created local user record', { email, userId: localUser.id });
    }

    return NextResponse.json({
      user: {
        id: localUser.id,
        email: localUser.email,
        name: localUser.name,
        image: localUser.image,
        role: localUser.role,
        plan: localUser.plan
      }
    });
  } catch (error) {
    logger.error('Error fetching Clerk/Prisma session', error);
    // If DB is offline / paused, fail open with fallback session using Clerk info to prevent UI crashes
    try {
      const sessionAuth = await clerkAuth();
      const clerkUser = await currentUser();
      if (sessionAuth?.userId && clerkUser) {
        const email = clerkUser.emailAddresses[0]?.emailAddress ?? '';
        return NextResponse.json({
          user: {
            id: `clerk_${sessionAuth.userId}`,
            email,
            name: `${clerkUser.firstName ?? ''} ${clerkUser.lastName ?? ''}`.trim() || 'User',
            image: clerkUser.imageUrl,
            role: 'CLIENT',
            plan: 'FREE'
          }
        });
      }
    } catch {}
    return NextResponse.json({ user: null });
  }
}
export const dynamic = 'force-dynamic';
