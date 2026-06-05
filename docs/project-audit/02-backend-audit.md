# 02 Backend Audit

## Summary

The backend is feature-rich and organized around Next.js route handlers plus shared service utilities. It already supports many advanced domains: AI generation, meal plans, training plans, payments, referrals, partner management, notifications, admin analytics, and wallet flows.

The main backend weakness is inconsistent route discipline. Some routes are well protected and validated; others are demo remnants or have less strict checks. A production app should make the secure path the default through reusable wrappers.

## Current Strengths

- Most user-owned API routes call `auth()`.
- Admin routes usually check `session.user.role === 'ADMIN'`.
- Partner routes usually check `PARTNER` or `ADMIN`.
- AI generation has a rate-limit helper.
- Many routes use Zod validation.
- Admin actions have an audit log service.
- Payment flows attempt idempotency through `ProcessedWebhookEvent`.
- Prisma access is centralized through `src/lib/prisma.ts`.
- AI provider code is separated into provider modules.

## Major Issues

### Mock Product API Is Publicly Mutable

Files:

- `src/app/api/products/route.ts`
- `src/app/api/products/[id]/route.ts`
- `src/features/products/api/service.ts`
- `src/constants/mock-api.ts`

Problem:

These routes use `fakeProducts` and allow create, update, and delete operations without authentication or admin checks. Even if this is demo functionality, it lives under `/api/products` and looks like production API surface.

Risk:

- Public unauthenticated mutation endpoint.
- Misleading product/admin behavior.
- Future developers may assume it is real.

Fix:

- If products are not part of the production app, remove product pages and APIs.
- If products are needed, create a real Prisma `Product` model or reuse existing schema.
- Require admin role for POST, PUT, DELETE.
- Add Zod schemas for product create/update.
- Add route tests for unauthenticated, client, partner, and admin access.

### Route Authorization Is Repeated Inline

Problem:

Every route repeats its own `auth()` and role check. This creates drift.

Fix:

Create shared helpers:

```ts
export async function requireUser() {}
export async function requireAdmin() {}
export async function requirePartnerOrAdmin() {}
export async function parseJsonBody<T>(req: NextRequest, schema: z.ZodSchema<T>) {}
export function jsonError(status: number, message: string) {}
```

Then rewrite routes to use these helpers consistently.

### Payment Logic Is Duplicated

Files:

- `src/app/api/billing/chapa-webhook/route.ts`
- `src/app/api/billing/chapa-verify/route.ts`

Problem:

Both routes contain similar payment finalization logic: idempotency, transaction verification, plan upgrade, deposit handling, referral commission handling, and partner payout record creation.

Risk:

- One path may be fixed while the other stays vulnerable.
- Business logic divergence.
- Harder testing.

Fix:

Extract shared service:

```ts
finalizeVerifiedChapaTransaction(txRef: string, source: 'webhook' | 'manual-verify')
```

The service should:

- Verify transaction with Chapa.
- Validate metadata.
- Enforce idempotency.
- Process deposit or subscription.
- Update partner/referral state.
- Write audit/payment logs.

### AI Rate Limiting Is Too Narrow

Good:

- `src/lib/rate-limit.ts` defines AI, API, auth, and webhook limiters.
- `rejectIfAiRateLimited` is used in `src/app/api/coach/generate-plan/route.ts`.

Problem:

General API and auth limiting are not applied broadly. Expensive routes such as meal generation, training generation, barcode lookup, YouTube lookup, and AI chat should be consistently limited.

Fix:

- Apply AI limiter to all AI generation routes.
- Apply API limiter to mutation-heavy user routes.
- Apply auth limiter to credentials login/register flows.
- Apply webhook limiter to public webhook routes.

### Error Handling Is Inconsistent

Problem:

Routes mix `console.error`, `logger`, raw `NextResponse.json`, direct Zod parsing, and varied error formats.

Fix:

Create a route handler wrapper:

```ts
withApiHandler(async ({ req, session }) => {});
```

Features:

- Standard error shape.
- Zod error formatting.
- Sentry capture.
- Optional auth/role.
- Optional rate limit.
- Request ID logging.

## Recommended Backend Additions

- Shared route guard helpers.
- Shared payment service.
- API response types.
- Route-level integration tests.
- Server-side request ID.
- Centralized logging metadata: userId, route, method, requestId.
- Consistent idempotency keys for payment and AI generation jobs.
- API permissions matrix in docs.

## Recommended Backend Removals

- Public mock product routes.
- Duplicate Chapa webhook route.
- Unused demo API modules.
- Console logging in production paths.

## Backend Priority Checklist

- [ ] Secure or remove product APIs.
- [ ] Delete or lock down `/api/chapa/webhook`.
- [ ] Extract Chapa finalization service.
- [ ] Add shared `requireAdmin`, `requireUser`, `requirePartner` helpers.
- [ ] Apply rate limiting to all expensive AI routes.
- [ ] Add route tests for admin, partner, client, and unauthenticated requests.
- [ ] Replace `console` calls with `logger`.
