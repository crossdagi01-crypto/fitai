import { auth as clerkAuth, currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { logger } from '@/lib/logger';

/**
 * Backward-compatible auth() helper that integrates Clerk authentication
 * with our local Prisma database.
 */
export async function auth() {
  try {
    const sessionAuth = await clerkAuth();
    if (!sessionAuth.userId) {
      return null;
    }

    const clerkUser = await currentUser();
    if (!clerkUser) {
      return null;
    }

    const email = clerkUser.emailAddresses[0]?.emailAddress;
    if (!email) {
      return null;
    }

    let localUser = await prisma.user.findUnique({
      where: { email, deletedAt: null }
    });

    if (!localUser) {
      const userData = {
        name: `${clerkUser.firstName ?? ''} ${clerkUser.lastName ?? ''}`.trim() || 'User',
        image: clerkUser.imageUrl,
        role: 'CLIENT' as const,
        plan: 'FREE' as const
      };

      localUser = await prisma.user.upsert({
        where: { email },
        update: {
          deletedAt: null,
          name: userData.name,
          image: userData.image
        },
        create: { email, ...userData }
      });
      logger.info('Clerk: Dynamically provisioned local user record', {
        email,
        userId: localUser.id
      });
    }

    return {
      user: {
        id: localUser.id,
        email: localUser.email,
        name: localUser.name,
        image: localUser.image,
        role: localUser.role as UserRole,
        plan: localUser.plan
      }
    };
  } catch (error) {
    const err = error as { status?: number; message?: string; name?: string; code?: string };
    const message = err.message ?? 'Unknown error';
    const isSignedOut =
      err.status === 401 ||
      err.status === 404 ||
      message.includes('No active session') ||
      message.includes('not authenticated');

    if (isSignedOut) {
      return null;
    }

    logger.error('Clerk/Prisma auth lookup failed', {
      code: err.code,
      errorName: err.name,
      message: message.slice(0, 200)
    });
    return null;
  }
}

/**
 * Admin: Start Impersonation Session
 * Used by admin route to mock user credentials.
 */
export async function createImpersonationSession(
  adminId: string,
  targetUserId: string,
  reason?: string
): Promise<{ token: string; expiresAt: Date }> {
  const crypto = await import('crypto');
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000); // 4 hours

  await prisma.impersonationSession.create({
    data: {
      adminUserId: adminId,
      targetUserId,
      token,
      expiresAt,
      reason
    }
  });

  logger.info('Admin: Impersonation session created', {
    adminId,
    targetUserId,
    expiresAt: expiresAt.toISOString()
  });

  return { token, expiresAt };
}
