# 05 Server Deployment Audit

## Summary

The app is intended to deploy as a modern Next.js production service, likely on Vercel, with Postgres/Neon, Upstash Redis, Sentry, payment providers, and AI provider APIs.

The current deployment blocker is the Next 16 build failure caused by Turbopack default behavior and custom webpack configuration.

## Current Strengths

- `next.config.ts` defines security headers.
- Sentry is configured.
- Standalone output can be enabled through `BUILD_STANDALONE`.
- Dockerfiles exist.
- CI has build, database, security, and deploy jobs.
- Prisma client supports Neon serverless adapter.
- Compression and image formats are configured.

## Critical Build Issue

Observed:

`npm run build` fails with:

```text
This build is using Turbopack, with a `webpack` config and no `turbopack` config.
```

Cause:

Next.js 16 enables Turbopack by default. `next.config.ts` has a custom `webpack` function. Next requires either explicit webpack build, migrated Turbopack config, or an explicit empty Turbopack config if appropriate.

Fix options:

Option A: fastest.

```json
{
  "scripts": {
    "build": "next build --webpack"
  }
}
```

Option B: migrate config.

- Remove webpack fallbacks if not needed.
- Add `turbopack` config.
- Verify Sentry plugin compatibility.

Option C: silence with empty Turbopack config only if custom webpack is not needed.

```ts
turbopack: {
}
```

Recommended:

Use `next build --webpack` first to unblock production, then migrate later.

## Runtime Environment Requirements

Required production variables should be validated:

- `DATABASE_URL`
- `DIRECT_URL`
- `AUTH_SECRET`
- `NEXTAUTH_URL` or equivalent canonical app URL
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `CHAPA_SECRET_KEY` or `CHAPA_API_KEY`
- `CHAPA_WEBHOOK_SECRET`
- `LEDGER_SECRET`
- `ADMIN_MASTER_KEY`
- `OPENROUTER_API_KEY` or configured AI provider keys
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`
- `SENTRY_AUTH_TOKEN`, `NEXT_PUBLIC_SENTRY_DSN`, project/org values if Sentry enabled

Add fail-closed validation for required production env vars.

## Security Headers

Good:

- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- `Strict-Transport-Security`
- `Content-Security-Policy`
- `poweredByHeader: false`

Needs improvement:

- CSP uses `unsafe-inline`.
- CSP uses `unsafe-eval`.
- `img-src` allows `http:`.
- `connect-src` includes broad `wss:` and `ws:`.
- `Access-Control-Allow-Origin` is set globally for APIs but there is no full preflight handler strategy.

Fix:

- Introduce nonce-based CSP.
- Remove `unsafe-eval` in production.
- Remove `http:` image source.
- Restrict websocket sources to known providers.
- Implement explicit OPTIONS handling where CORS is needed.

## Caching

Current:

- Static cache headers are customized for `/_next/static`.
- API routes use no-store.

Risk:

Next warns that custom Cache-Control headers for `/_next/static` can break dev behavior.

Fix:

- Consider removing custom cache for `/_next/static`; Next handles these assets.
- Keep API no-store.
- Add route-specific cache policies for public marketing content only.

## Docker

Dockerfiles exist:

- `Dockerfile`
- `Dockerfile.bun`

Recommendations:

- Ensure Docker build uses same package manager as CI.
- Avoid mixing npm, bun, and package-lock/bun.lock unless intentional.
- Add healthcheck endpoint.
- Ensure build command handles Next 16 webpack/Turbopack issue.

## Server Priority Checklist

- [ ] Change build script to `next build --webpack` or migrate to Turbopack.
- [ ] Add production env validation.
- [ ] Tighten CSP.
- [ ] Remove custom `/_next/static` cache header unless required.
- [ ] Validate Docker build.
- [ ] Add healthcheck endpoint.
- [ ] Verify Vercel deploy environment variables.
