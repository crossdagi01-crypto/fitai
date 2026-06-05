# 04 Database Audit

## Summary

The Prisma schema is large and expressive. It supports user profiles, meal planning, training programs, exercise logs, progress logs, food data, partner/referral programs, payments, AI usage tracking, admin audit logs, notifications, gamification, recipes, exercises, and import tracking.

The critical operational gap is that there is no `prisma/migrations` directory. The app has a schema, but the database change history is not committed. For a production system, that is a major problem.

## Current Strengths

- Rich domain schema.
- Many useful indexes.
- Soft delete support on `User`.
- Audit table for admin actions.
- AI usage logs by provider/task/user.
- Idempotency table for processed webhooks.
- Separate partner, referral, commission, and payout models.
- Exercise and recipe import data models.
- User profile and dietary preferences are normalized.

## Critical Issues

### Missing Prisma Migrations

Observed:

- `prisma/migrations` does not exist.
- CI calls `npx prisma migrate deploy`.
- CI also references `./prisma/migrations` in the schema drift check.

Risk:

- CI database job cannot reliably pass.
- Production deploys cannot apply schema changes.
- Schema drift is likely.
- Developers cannot reproduce database state.

Fix:

Create an initial migration:

```bash
npx prisma migrate dev --name initial_schema
```

Then commit:

- `prisma/migrations/**`
- `prisma/schema.prisma`

Also update CI drift check to fail on drift instead of echoing.

### Float Money Fields

Examples:

- `User.walletBalance Float`
- `Partner.totalEarned Float`
- `Commission.amount Float`
- `PartnerPayout.amount Float`
- `SubscriptionEvent.amount Float`

Risk:

- Floating-point rounding errors.
- Ledger reconciliation drift.
- Payment disputes.

Existing mitigation:

- `walletBalanceCents Int` exists on `User`.

Fix:

- Make integer cents the authoritative money representation.
- Add cents fields to commissions, payouts, and subscription events.
- Keep float fields temporarily for compatibility.
- Migrate old rows.
- Update all wallet/payment code to use cents.

### User Soft Delete Is Not Applied Everywhere

`User.deletedAt` exists.

Risk:

Some queries may still return deleted users unless every query explicitly filters `deletedAt: null`.

Fix:

- Create shared user query helpers.
- Add route tests for deleted users.
- Consider middleware or service-layer conventions.

### Some Relations Could Use More Uniqueness

Review uniqueness around:

- Active plan per user.
- Active training program per user.
- Payment transaction references.
- Partner payout idempotency.
- Daily progress log per user/day.

Fix:

- Add compound unique indexes where business rules require uniqueness.
- Example: daily habit/progress check-in uniqueness by user and date bucket may need a dedicated date column.

## Index Improvements

Potential indexes to review:

- `TrainingProgram(userId, status, createdAt)`
- `MealPlan(userId, status, startDate)`
- `SubscriptionEvent(userId, createdAt)`
- `SubscriptionEvent(externalId)`
- `Commission(status, month)`
- `PartnerPayout(status, month)`
- `Notification(userId, status, createdAt)` already exists.
- `AiUsageLog(provider, createdAt)` already exists.

Only add indexes after checking real query patterns and avoiding index bloat.

## Data Quality Improvements

- Add constraints for rating ranges, RPE ranges, mood scores, energy levels.
- Add normalized date column for daily check-ins.
- Add explicit currency normalization.
- Add `createdBy`, `updatedBy` for admin-managed content.
- Add status enums instead of free string fields where possible.

## Database Removals

- Remove duplicate legacy money fields after migration to cents.
- Remove schema extension duplication if `schema-extensions.prisma` is no longer used.
- Remove stale seed data that does not match current product.

## Database Priority Checklist

- [ ] Generate and commit initial Prisma migration.
- [ ] Update CI database drift check to fail properly.
- [ ] Move wallet/payment logic to integer cents.
- [ ] Add payment/referral idempotency constraints.
- [ ] Add deleted-user route tests.
- [ ] Review index coverage against real queries.

