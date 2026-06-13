import NextAuth from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { logger } from '@/lib/logger';

// ─────────────────────────────────────────────────────────
// Adapter — lazy init to survive DB startup delays
// ─────────────────────────────────────────────────────────

function getAdapter() {
  try {
    return PrismaAdapter(prisma);
  } catch (e) {
    logger.warn('PrismaAdapter unavailable — falling back to JWT-only mode', {
      error: String(e)
    });
    return undefined;
  }
}

// ─────────────────────────────────────────────────────────
// JWT Staleness Threshold
// How long before we re-validate a user's role/plan from the DB.
// Prevents stale roles (e.g., revoked admin) from persisting.
// ─────────────────────────────────────────────────────────

const ROLE_REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: getAdapter(),
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 }, // 30 days

  pages: {
    signIn: '/auth/sign-in',
    error: '/auth/error'
  },

  providers: [
    // ✅ SECURITY: Only register Google OAuth when credentials are configured.
    // In production, missing credentials are a fatal error.
    // In development, the provider is simply skipped.
    ...(() => {
      const clientId = process.env.AUTH_GOOGLE_ID;
      const clientSecret = process.env.AUTH_GOOGLE_SECRET;

      if (!clientId || !clientSecret) {
        if (process.env.NODE_ENV === 'production') {
          throw new Error(
            '[AUTH] AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET are required in production. ' +
              'Set them in your deployment environment variables.'
          );
        }
        // Dev/test: skip Google provider
        return [];
      }

      return [
        GoogleProvider({
          clientId,
          clientSecret,
          allowDangerousEmailAccountLinking: true,
          authorization: {
            params: {
              prompt: 'consent',
              access_type: 'offline',
              response_type: 'code'
            }
          }
        })
      ];
    })(),

    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          logger.warn('Auth: Missing credentials in login attempt');
          return null;
        }

        // ✅ SECURITY: Rate limit login attempts by email to protect against brute forcing
        const { limitApi } = await import('@/lib/rate-limit');
        const emailStr = String(credentials.email).toLowerCase().trim();
        const rlResult = await limitApi(`auth-login:${emailStr}`);
        if (!rlResult.allowed) {
          logger.warn('Auth: Rate limit exceeded for email', { email: emailStr });
          throw new Error('Too many login attempts. Please try again later.');
        }

        try {
          const user = await prisma.user.findUnique({
            where: {
              email: credentials.email as string,
              deletedAt: null // ✅ Respect soft-delete
            }
          });

          if (!user) {
            logger.warn('Auth: User not found', { email: credentials.email });
            return null;
          }
          if (!user.password) {
            logger.warn('Auth: No password set — OAuth account', { email: credentials.email });
            return null;
          }

          const isValid = await bcrypt.compare(credentials.password as string, user.password);

          if (!isValid) {
            logger.warn('Auth: Invalid password', { email: credentials.email });
            return null;
          }

          logger.info('Auth: Credentials login successful', {
            userId: user.id,
            role: user.role
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            role: user.role,
            plan: user.plan,
            roleUpdatedAt: user.roleUpdatedAt?.getTime() ?? Date.now()
          };
        } catch (e) {
          logger.error('Auth: Database error during authorize', e);
          return null;
        }
      }
    })
  ],

  callbacks: {
    // ─────────────────────────────────────────────────────
    // JWT Callback — called on login + token refresh
    // ─────────────────────────────────────────────────────
    async jwt({ token, user, trigger, session: updatedSession }) {
      // Initial sign-in: bake user data into token
      if (user) {
        token.id = user.id;
        token.role = (user as any).role ?? 'CLIENT';
        token.plan = (user as any).plan ?? 'FREE';
        token.roleUpdatedAt = (user as any).roleUpdatedAt ?? Date.now();
        token.lastRoleCheck = Date.now();
      }

      // Handle session update trigger (e.g., after subscription change)
      if (trigger === 'update' && updatedSession) {
        token.plan = updatedSession.plan ?? token.plan;
        token.role = updatedSession.role ?? token.role;
        token.lastRoleCheck = Date.now();
        return token;
      }

      // ✅ SECURITY FIX: Periodically re-validate role/plan from DB.
      // This ensures a deactivated admin or downgraded user doesn't retain
      // stale privileges for the full 30-day JWT lifetime.
      const lastCheck = (token.lastRoleCheck as number) ?? 0;
      if (Date.now() - lastCheck > ROLE_REFRESH_INTERVAL_MS) {
        try {
          const freshUser = await prisma.user.findUnique({
            where: { id: token.id as string, deletedAt: null },
            select: { role: true, plan: true, roleUpdatedAt: true }
          });

          if (!freshUser) {
            // User was deleted — invalidate token
            logger.warn('Auth: JWT refresh found deleted user', { userId: token.id });
            return { ...token, error: 'UserDeleted' };
          }

          token.role = freshUser.role;
          token.plan = freshUser.plan;
          token.lastRoleCheck = Date.now();
        } catch (e) {
          // DB unavailable — keep existing token values (fail open)
          logger.warn('Auth: JWT role refresh DB query failed', {
            userId: token.id,
            error: String(e)
          });
        }
      }

      // ✅ SECURITY FIX: Handle impersonation in JWT, not session callback.
      // This avoids 3 DB queries on every session() call.
      // Impersonation is baked into the token on-demand.
      if (token.impersonatingUserId) {
        // Already impersonating — validate the session is still valid
        try {
          const imp = await prisma.impersonationSession.findFirst({
            where: {
              token: token.impersonationToken as string,
              revokedAt: null,
              expiresAt: { gt: new Date() }
            },
            select: { targetUserId: true }
          });

          if (!imp) {
            // Session expired or revoked — drop impersonation
            delete token.impersonatingUserId;
            delete token.impersonationToken;
            delete token.isImpersonating;
          }
        } catch (e) {
          logger.warn('Auth: Impersonation refresh failed', { error: String(e) });
        }
      }

      return token;
    },

    // ─────────────────────────────────────────────────────
    // Session Callback — called on session() / useSession()
    // ✅ SECURITY FIX: NO DB queries here. Everything comes from JWT.
    // ─────────────────────────────────────────────────────
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        (session.user as any).plan = token.plan;

        // Surface impersonation state from token (set in jwt callback)
        if (token.isImpersonating) {
          (session as any).isImpersonating = true;
          (session as any).adminId = token.adminId;
          session.user.id = token.impersonatingUserId as string;
        }

        // Surface token errors (e.g., deleted user)
        if (token.error) {
          (session as any).error = token.error;
        }
      }

      return session;
    }
  }
});

// ─────────────────────────────────────────────────────────
// Admin: Start Impersonation Session
// Called from admin API route — sets impersonation state in JWT
// ─────────────────────────────────────────────────────────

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
