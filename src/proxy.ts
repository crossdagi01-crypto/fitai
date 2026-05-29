import { auth } from '@/lib/auth';
import { NextResponse } from 'next/server';

const publicRoutes = ['/', '/auth/sign-in', '/auth/sign-up', '/auth/error'];
const adminRoutes = [
  '/dashboard/admin',
  '/dashboard/users',
  '/dashboard/product',
  '/dashboard/workspaces',
  '/dashboard/exclusive'
];
const partnerRoutes = ['/dashboard/partner'];

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const userRole = req.auth?.user?.role;

  const isPublicRoute = publicRoutes.some(
    (route) =>
      nextUrl.pathname === route ||
      nextUrl.pathname.startsWith('/api/auth') ||
      nextUrl.pathname === '/api/billing/chapa-webhook' ||
      nextUrl.pathname === '/api/billing/chapa-verify'
  );

  // Allow public routes always
  if (isPublicRoute) return NextResponse.next();

  // Redirect unauthenticated users to sign in
  if (!isLoggedIn) {
    const signInUrl = new URL('/auth/sign-in', nextUrl.origin);
    signInUrl.searchParams.set('callbackUrl', nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Admin-only routes
  if (adminRoutes.some((r) => nextUrl.pathname.startsWith(r))) {
    if (userRole !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard/overview', nextUrl.origin));
    }
  }

  // Partner-only routes
  if (partnerRoutes.some((r) => nextUrl.pathname.startsWith(r))) {
    if (userRole !== 'PARTNER' && userRole !== 'ADMIN') {
      return NextResponse.redirect(new URL('/dashboard/overview', nextUrl.origin));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public|api/auth).*)']
};
