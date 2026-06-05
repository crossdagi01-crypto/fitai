# 01 Executive Overview

FitLife AI is a substantial full-stack application, not only a prototype. It has a real Next.js application, Prisma schema, authentication, dashboards, AI plan generation, Chapa and Stripe payment logic, admin tooling, partner workflows, analytics, notification flows, Sentry configuration, and CI.

The biggest issue is not lack of ambition. The biggest issue is production readiness. The app has many advanced pieces, but they need stricter consistency, fewer demo remnants, stronger route-level security, cleaner database workflow, and a working CI/build pipeline.

## System Shape

Core application:

- Next.js 16 App Router.
- React 19.
- Prisma with PostgreSQL.
- Neon serverless support.
- NextAuth v5 beta.
- Tailwind CSS v4 and Radix UI.
- AI providers: OpenRouter, Gemini, OpenAI, Anthropic abstractions.
- Chapa and Stripe payment-related logic.
- Inngest for async/background workflows.
- Sentry for observability.
- Admin, partner, client, meal, training, gamification, wallet, and notification modules.

Important folders:

- `src/app`: pages and API route handlers.
- `src/features`: domain UI and feature modules.
- `src/lib`: shared backend/client utilities.
- `prisma`: database schema and seed scripts.
- `docs`: local documentation.
- `temp-repos`: imported/reference data that should not be part of app lint/build scope.

## Maturity Assessment

Backend maturity: medium-high.

There are many real service paths, but API authorization is inconsistent in places, some demo APIs remain, and shared route wrappers are missing.

Frontend maturity: medium.

There is a broad UI system and many screens, but accessibility failures and demo screens reduce production quality.

Database maturity: medium.

The schema is comprehensive, but there is no committed migrations directory. That is a serious operational gap.

Security maturity: medium.

The project has good intent: JWT role refresh, admin gates, audit logs, webhook idempotency, security headers. But duplicated weak webhook paths, fallback secrets, permissive CSP, and public verification routes need attention.

Workflow maturity: low-medium.

CI exists, but build and lint currently fail. Database migration workflow also cannot work as written without migrations.

## Top Risks

1. The production build fails.
2. CI lint fails and includes third-party imported code.
3. Payment webhook surface is duplicated and one Chapa webhook path lacks signature verification.
4. Demo product APIs are publicly mutable and backed by mock state.
5. Prisma migrations are absent.
6. Secrets can silently fall back to insecure defaults.
7. Some sensitive admin views can expose too much.
8. General API rate limiting is not consistently applied.

## Recommended Execution Order

Phase 1: Make the app build and CI meaningful.

- Pin `next build --webpack` or migrate `next.config.ts` to Turbopack.
- Exclude `temp-repos`, `scratch`, `.next`, generated screenshots, and debug files from lint/format.
- Fix app lint errors.
- Generate initial Prisma migration.

Phase 2: Remove obvious production hazards.

- Remove or protect mock product APIs.
- Remove or secure `/api/chapa/webhook`.
- Make required secrets fail closed.
- Tighten CSP.

Phase 3: Normalize backend architecture.

- Add shared route wrappers for auth, roles, body validation, errors, and rate limiting.
- Consolidate payment processing logic.
- Move wallet math to integer cents.

Phase 4: Improve product polish.

- Fix onboarding accessibility.
- Reduce demo pages.
- Add Playwright smoke tests.
- Add admin and partner workflow tests.

