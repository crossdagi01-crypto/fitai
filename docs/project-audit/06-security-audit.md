# 06 Security Audit

## Summary

FitLife AI already has several strong security ideas: auth, role-based admin access, JWT role refresh, soft-delete awareness in login, payment idempotency, audit logs, security headers, and secret encryption helpers.

However, there are high-priority issues that need fixing before production. The most important are duplicated Chapa webhook handling, fallback secrets, overly permissive CSP, mock public mutation routes, and inconsistent API hardening.

## High-Risk Findings

### Unsigned Chapa Webhook Route

File:

- `src/app/api/chapa/webhook/route.ts`

Problem:

This route accepts JSON and calls `handleChapaWebhook(payload)` without validating a Chapa signature.

There is another stronger route:

- `src/app/api/billing/chapa-webhook/route.ts`

That route checks `x-chapa-signature` or `chapa-signature`.

Risk:

Attackers may hit the weaker webhook path if it remains deployed.

Fix:

- Delete `src/app/api/chapa/webhook/route.ts`, or
- Make it delegate to the same verified handler as `/api/billing/chapa-webhook`, or
- Require a signed internal secret if used only for health/debug.

### Public Manual Chapa Verify Route

File:

- `src/app/api/billing/chapa-verify/route.ts`

Problem:

The route is public in `src/proxy.ts`. It verifies transaction state with Chapa, which is good, but public manual verification can still be abused for repeated calls and race pressure.

Fix:

- Require authenticated user and match `meta.userId` to `session.user.id`, or
- Require a short-lived signed verification token generated during checkout, or
- Rate-limit heavily by IP and transaction reference.

### Fallback Ledger Secret

File:

- `src/lib/security.ts`

Problem:

`LEDGER_SECRET` falls back to a hardcoded value.

Risk:

If production env is missing the secret, transaction signatures become predictable.

Fix:

Production must fail closed:

```ts
if (process.env.NODE_ENV === 'production' && !process.env.LEDGER_SECRET) {
  throw new Error('LEDGER_SECRET is required in production');
}
```

### Public Mock Product Mutation Routes

Files:

- `src/app/api/products/route.ts`
- `src/app/api/products/[id]/route.ts`

Problem:

Unauthenticated create/update/delete endpoints.

Fix:

- Remove routes or require admin auth.

### Admin Sensitive Credential View

File:

- `src/features/admin/api/service.ts`

Problem:

`getUserDeepView` can return `passwordHash: bcrypt:${user.password}`. The route masks it unless `sensitive=true`, but even admins do not need the hash.

Risk:

If an admin session is compromised, password hashes can be exfiltrated.

Fix:

- Never return actual password hashes through API.
- Keep only metadata such as `hasPassword: true`, `passwordAlgorithm: bcrypt`.

## Medium-Risk Findings

### CSP Too Permissive

File:

- `next.config.ts`

Problem:

CSP includes:

- `unsafe-inline`
- `unsafe-eval`
- `img-src http:`
- broad websocket sources

Fix:

- Remove `unsafe-eval` in production.
- Use nonce-based script policy.
- Remove `http:` image source.
- Tighten `connect-src`.

### Rate Limits Are Not Applied Everywhere

File:

- `src/lib/rate-limit.ts`

Good:

The limiter module exists.

Problem:

The helpers are not consistently used across routes.

Fix:

- Apply auth limiter to login/register.
- Apply AI limiter to all AI generation endpoints.
- Apply API limiter to mutation routes.
- Apply webhook limiter to webhook endpoints.

### Auth Provider Empty String Defaults

File:

- `src/lib/auth.ts`

Problem:

Google provider uses empty strings if env vars are missing.

Fix:

- Only register Google provider when env vars exist.
- In production, fail if OAuth is expected but missing.

### Fail-Open JWT Role Refresh

File:

- `src/lib/auth.ts`

Behavior:

If DB role refresh fails, token values are kept.

Tradeoff:

This preserves availability but can allow stale privileges during DB outage.

Fix options:

- For admin sessions, fail closed or shorten refresh interval.
- Add emergency admin revocation list in Redis.
- Force re-auth for high-risk admin actions.

## Security Enhancements To Add

- Centralized security env validation.
- Route-level CSRF protection for browser-origin mutations.
- Strict origin checks for sensitive POST routes.
- Admin re-auth for sensitive actions:
  - impersonation
  - payout approval
  - AI provider key changes
  - viewing sensitive user data
- Immutable audit logs or append-only event store for critical admin/payment actions.
- Security tests for route access.
- Secret scanning configured to scan all files, not only verified secrets.

## Security Priority Checklist

- [ ] Delete or secure `/api/chapa/webhook`.
- [ ] Protect `/api/billing/chapa-verify`.
- [ ] Remove fallback `LEDGER_SECRET`.
- [ ] Never return password hashes in API.
- [ ] Remove or auth-gate product mutation APIs.
- [ ] Tighten CSP.
- [ ] Apply rate limiting consistently.
- [ ] Add CSRF/origin checks for sensitive browser mutations.
- [ ] Add admin re-auth for high-risk actions.

