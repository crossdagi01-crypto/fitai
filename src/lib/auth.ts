import NextAuth from 'next-auth';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@/lib/prisma';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';

// Build adapter lazily — if the DB is unreachable at module-load time the
// route handler would crash and Next.js would serve an HTML 404 instead of
// the expected JSON, causing the "Unexpected token '<'" ClientFetchError.
function getAdapter() {
  try {
    return PrismaAdapter(prisma);
  } catch (e) {
    console.warn('[auth] PrismaAdapter unavailable — falling back to JWT-only mode:', e);
    return undefined;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: getAdapter(),
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/auth/sign-in',
    error: '/auth/error'
  },
  providers: [
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID || 'placeholder-id',
      clientSecret: process.env.AUTH_GOOGLE_SECRET || 'placeholder-secret',
      allowDangerousEmailAccountLinking: true,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code'
        }
      }
    }),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        console.log('[auth] Authorizing credentials email:', credentials?.email);
        if (!credentials?.email || !credentials?.password) {
          console.warn('[auth] Missing email or password in request credentials');
          return null;
        }

        try {
          const user = await prisma.user.findUnique({
            where: { email: credentials.email as string }
          });

          if (!user) {
            console.warn('[auth] User not found in database:', credentials.email);
            return null;
          }
          if (!user.password) {
            console.warn('[auth] User has no password set in database:', credentials.email);
            return null;
          }

          const isValid = await bcrypt.compare(credentials.password as string, user.password);

          console.log('[auth] Cryptographic password matches user record:', isValid);
          if (!isValid) {
            console.warn('[auth] Cryptographic password mismatch for user:', credentials.email);
            return null;
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            role: user.role
          };
        } catch (e) {
          console.error('[auth] Database error during authorize execution:', e);
          return null;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: UserRole }).role ?? 'CLIENT';
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
      }

      try {
        const { cookies } = await import('next/headers');
        const cookieStore = await cookies();
        const impToken = cookieStore.get('impersonation_token')?.value;
        if (impToken) {
          const dbSession = await prisma.impersonationSession.findFirst({
            where: {
              token: impToken,
              revokedAt: null,
              expiresAt: { gt: new Date() }
            }
          });

          if (dbSession) {
            // Verify original user is indeed an ADMIN
            const adminUser = await prisma.user.findUnique({
              where: { id: token.id as string }
            });

            if (adminUser?.role === 'ADMIN') {
              const targetUser = await prisma.user.findUnique({
                where: { id: dbSession.targetUserId }
              });

              if (targetUser) {
                session.user.id = targetUser.id;
                session.user.email = targetUser.email;
                session.user.name = targetUser.name;
                session.user.role = targetUser.role;
                (session as any).isImpersonating = true;
                (session as any).adminId = adminUser.id;
              }
            }
          }
        }
      } catch (e) {
        console.error('[auth] Impersonation check in session callback failed:', e);
      }

      return session;
    }
  }
});
