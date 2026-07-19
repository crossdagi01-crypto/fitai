import { auth } from '@/lib/auth';

export const runtime = 'nodejs';

/**
 * GET /api/auth/[...nextauth]
 *
 * Route handler entrypoint for NextAuth-compatible auth routes.
 * Delegates to the auth() helper for session validation.
 * Required for compatibility with NextAuth-based middleware and route patterns.
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(JSON.stringify({ user: session.user }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function POST(request: Request) {
  return new Response(
    JSON.stringify({ error: 'Method not allowed. Use Clerk sign-in/sign-up routes.' }),
    { status: 405, headers: { 'Content-Type': 'application/json' } }
  );
}
