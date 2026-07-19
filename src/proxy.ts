import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse, NextRequest } from 'next/server';

// ─────────────────────────────────────────────────────────────
// Upstash Ratelimit — imported dynamically so it doesn't crash
// in environments where UPSTASH vars aren't configured.
// ─────────────────────────────────────────────────────────────

type LimitFn = (id: string) => Promise<{ success: boolean; reset: number; remaining: number }>;

let _limiters: {
  ai: LimitFn;
  auth: LimitFn;
  api: LimitFn;
  billing: LimitFn;
} | null = null;

async function getLimiters() {
  if (_limiters) return _limiters;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    // Redis not configured — skip rate limiting (dev mode)
    const allow: LimitFn = async () => ({ success: true, reset: 0, remaining: 999 });
    _limiters = { ai: allow, auth: allow, api: allow, billing: allow };
    return _limiters;
  }

  const { Ratelimit } = await import('@upstash/ratelimit');
  const { Redis } = await import('@upstash/redis');
  const redis = new Redis({ url, token });

  const make = (limit: number, window: string, prefix: string): LimitFn => {
    const rl = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        limit,
        window as Parameters<typeof Ratelimit.slidingWindow>[1]
      ),
      prefix: `mw:${prefix}`,
      analytics: false // disable analytics in proxy for speed
    });
    return (id) => rl.limit(id);
  };

  _limiters = {
    ai: make(5, '1 h', 'ai'),
    auth: make(10, '15 m', 'auth'),
    billing: make(30, '1 m', 'billing'),
    api: make(120, '1 m', 'api')
  };

  return _limiters;
}

// ─────────────────────────────────────────────────────────────
// Client IP helper
// ─────────────────────────────────────────────────────────────

function getIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip') ??
    req.headers.get('x-real-ip') ??
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    '127.0.0.1'
  );
}

// ─────────────────────────────────────────────────────────────
// Paths exempt from rate limiting
// ─────────────────────────────────────────────────────────────

const EXEMPT_PATHS = new Set(['/api/health', '/api/inngest']);

// ─────────────────────────────────────────────────────────────
// AI route patterns
// ─────────────────────────────────────────────────────────────

const AI_PATTERNS = [
  /^\/api\/plans\/.+\/generate/,
  /^\/api\/plans\/unified/,
  /^\/api\/coach\//,
  /^\/api\/training\/analyze-form/,
  /^\/api\/training\/generate/,
  /^\/api\/training\/injury-prevention/,
  /^\/api\/training\/strength-curve/,
  /^\/api\/meals\/generate/,
  /^\/api\/meals\/carb-cycling/,
  /^\/api\/meals\/prep-guide/,
  /^\/api\/meals\/supplements/,
  /^\/api\/meals\/adapt/,
  /^\/api\/plans\/meal\/generate/,
  /^\/api\/plans\/training\/generate/,
  /^\/api\/partner\/marketing-copy/
];

// ─────────────────────────────────────────────────────────────
// Rate limit response
// ─────────────────────────────────────────────────────────────

function tooManyRequests(reset: number) {
  const retryAfter = Math.max(0, Math.ceil((reset - Date.now()) / 1000));
  return NextResponse.json(
    { error: 'Too many requests. Please slow down.' },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfter),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(reset)
      }
    }
  );
}

// ─────────────────────────────────────────────────────────────
// Routing definitions
// ─────────────────────────────────────────────────────────────

const isPublicRoute = createRouteMatcher([
  '/',
  '/home',
  '/landing',
  '/premium-landing',
  '/hero-landing',
  '/about',
  '/contact',
  '/privacy-policy',
  '/terms-of-service',
  '/auth/sign-in(.*)',
  '/auth/sign-up(.*)',
  '/auth/forgot-password(.*)',
  '/auth/reset-password(.*)',
  '/auth/error',
  '/api/auth(.*)',
  '/api/billing/chapa-webhook',
  '/api/billing/chapa-verify',
  '/api/health',
  '/api/inngest'
]);

const adminRoutes = [
  '/dashboard/admin',
  '/dashboard/users',
  '/dashboard/workspaces',
  '/dashboard/exclusive'
];
const partnerRoutes = ['/dashboard/partner'];

// ─────────────────────────────────────────────────────────────
// Combined Proxy (Rate Limiter + Clerk Auth Router)
// ─────────────────────────────────────────────────────────────

export default clerkMiddleware(async (authObj, req) => {
  const { userId } = await authObj();
  const { pathname } = req.nextUrl;

  // 1. Rate Limiting for API Routes
  if (pathname.startsWith('/api/')) {
    if (!EXEMPT_PATHS.has(pathname)) {
      try {
        const limiters = await getLimiters();
        const ip = getIp(req);

        // Auth routes — keyed by IP
        if (pathname.startsWith('/api/auth/')) {
          const result = await limiters.auth(`ip:${ip}`);
          if (!result.success) return tooManyRequests(result.reset);
        } else {
          const rateLimitKey = userId ?? `ip:${ip}`;

          // AI generation routes
          if (AI_PATTERNS.some((p) => p.test(pathname))) {
            const result = await limiters.ai(`ai:${rateLimitKey}`);
            if (!result.success) return tooManyRequests(result.reset);
          }
          // Billing routes
          else if (pathname.startsWith('/api/billing/')) {
            const result = await limiters.billing(`billing:${rateLimitKey}`);
            if (!result.success) return tooManyRequests(result.reset);
          }
          // General API
          else {
            const result = await limiters.api(`api:${rateLimitKey}`);
            if (!result.success) return tooManyRequests(result.reset);
          }
        }
      } catch (err) {
        console.warn('[PROXY_RATE_LIMIT_ERROR]', err);
      }
    }
  }

  // 2. Authentication Routing Checks
  if (!isPublicRoute(req)) {
    // Automatically redirect to Clerk sign-in if unauthenticated
    await authObj.protect();

    // Role-based route guarding
    const isAdminRoute = adminRoutes.some((r) => pathname.startsWith(r));
    const isPartnerRoute = partnerRoutes.some((r) => pathname.startsWith(r));

    if (isAdminRoute || isPartnerRoute) {
      // Role checks run in the target server page/API handler where the authenticated
      // user's email is available. Clerk's currentUser() cannot run inside this proxy.
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest\\.json|sw\\.js|robots\\.txt|images|assets|mockups|leaflet|body\\.obj|next\\.svg|vercel\\.svg|shadcn-dashboard\\.png).*)',
    '/(api|trpc)(.*)',
    '/__clerk/:path*'
  ]
};
