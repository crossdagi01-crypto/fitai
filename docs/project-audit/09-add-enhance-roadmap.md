# 09 Add Enhance Roadmap

## Summary

This roadmap lists what to add or enhance after the critical build, lint, migration, and security cleanup is complete.

## Backend Enhancements

### Shared Route Framework

Add:

- `requireUser`
- `requireAdmin`
- `requirePartner`
- `withApiHandler`
- `parseJsonBody`
- `withRateLimit`
- `jsonError`

Benefits:

- Consistent security.
- Less copy/paste.
- Easier testing.
- Cleaner route files.

### Payment Service Layer

Add:

- `finalizeVerifiedChapaTransaction`
- `createCheckoutSession`
- `createDepositSession`
- `recordCommission`
- `reconcileWallet`

Benefits:

- One source of truth.
- Easier idempotency.
- Easier financial testing.

### AI Job Architecture

Add:

- Background job queue for all expensive AI tasks.
- Job status table.
- Retry policy.
- Provider fallback tracking.
- Cost budget guardrails.
- Prompt/version audit history.

Benefits:

- Better user experience for slow generation.
- Lower timeout risk.
- Better cost control.

## Database Enhancements

### Migrations

Add committed Prisma migrations.

### Money In Cents

Add cents fields to:

- Subscription events.
- Commissions.
- Partner payouts.
- Chapa payments.

Then migrate all payment logic to integer arithmetic.

### Operational Tables

Add:

- `ApiRequestLog` for high-risk routes.
- `AiGenerationJob`.
- `PaymentAttempt`.
- `SecurityEvent`.
- `UserSessionRevocation`.

## Security Enhancements

Add:

- Production env validator.
- Strict CSP with nonces.
- Admin re-auth for sensitive actions.
- CSRF/origin checks.
- Full API rate limiting.
- Secret rotation docs.
- Security tests.
- Payment replay tests.

## Frontend Enhancements

### Onboarding

Add:

- Save/resume.
- Accessible form labels.
- Better validation.
- Error recovery.
- Generation progress state.
- Mobile-first step navigation.

### Dashboard

Add:

- Better empty states.
- Role-specific quick actions.
- More consistent card density.
- Mobile overlap testing.
- User-visible generation job progress.

### Admin

Add:

- Audit link beside sensitive actions.
- Re-auth prompt for payouts/impersonation.
- Better filtering.
- Export controls.
- Bulk action safeguards.

### Partner

Add:

- Referral funnel analytics.
- Payout status timeline.
- Marketing asset library.
- Better commission explanation.
- Fraud/anomaly alerts.

## Workflow Enhancements

Add:

- Unit tests.
- Route authorization tests.
- Playwright smoke tests.
- Visual regression snapshots for key pages.
- Dependency review.
- Secret scanning.
- Build artifact size budget.
- Bundle analyzer.

## Suggested 30-Day Plan

Week 1:

- Fix build.
- Fix lint scope.
- Fix app lint errors.
- Generate migrations.
- Remove duplicate webhook.
- Secure/remove product APIs.

Week 2:

- Add shared API route helpers.
- Consolidate Chapa finalization.
- Apply rate limits.
- Add env validation.
- Add route auth tests.

Week 3:

- Move money handling to cents.
- Add Playwright smoke tests.
- Tighten CSP.
- Add admin re-auth for sensitive actions.

Week 4:

- Remove demo routes.
- Polish onboarding/mobile UI.
- Add job status for AI flows.
- Make CI security checks stricter.

