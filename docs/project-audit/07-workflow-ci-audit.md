# 07 Workflow CI Audit

## Summary

The project has a GitHub Actions workflow with lint, database, build, security, preview deploy, and production deploy jobs. That is a good foundation.

At the moment, however, the workflow is not trustworthy because local lint fails, build fails, and database migrations are missing.

## Current CI Jobs

File:

- `.github/workflows/ci.yml`

Jobs:

- `lint`
- `database`
- `build`
- `security`
- `deploy-preview`
- `deploy-production`

## Current Problems

### Lint Fails

Command:

```bash
npm run lint
```

Observed failures:

- App accessibility errors.
- Next `<img>` rule.
- Imported third-party files under `temp-repos`.

Fix:

- Add ignore patterns:

```json
"ignorePatterns": [
  ".next/**",
  "out/**",
  "build/**",
  "node_modules/**",
  "scripts/**",
  "scratch/**",
  "temp-repos/**",
  "*.png",
  "*.jpg",
  "*.txt"
]
```

- Fix remaining app lint errors.

### Build Fails

Command:

```bash
npm run build
```

Cause:

Next 16 uses Turbopack by default while `next.config.ts` contains custom webpack config.

Fix:

- Change `build` script to `next build --webpack`, or migrate config to Turbopack.

### Migrations Are Missing

Problem:

CI calls:

```bash
npx prisma migrate deploy
```

But `prisma/migrations` does not exist.

Fix:

- Generate and commit migrations.

### Schema Drift Check Does Not Fail

Current behavior:

The workflow uses `|| echo`, which reports drift but does not fail.

Fix:

Make drift fail CI:

```bash
npx prisma migrate diff \
  --from-migrations ./prisma/migrations \
  --to-schema-datamodel ./prisma/schema.prisma \
  --shadow-database-url "$DATABASE_URL" \
  --exit-code
```

### Security Audit Is Non-Blocking

Current:

`npm audit --audit-level=high` has `continue-on-error: true`.

Recommendation:

- Keep non-blocking while project is early.
- Move to blocking before production.
- Add dependency review for PRs.

## Workflow Improvements

### Add Type-Specific Jobs

Recommended jobs:

- `lint`
- `format`
- `typecheck`
- `unit-tests`
- `route-tests`
- `playwright-smoke`
- `database`
- `build`
- `security`

### Add Playwright Smoke Tests

Critical flows:

- Sign in.
- Sign up.
- Onboarding.
- Dashboard overview loads.
- Meal page loads.
- Training page loads.
- AI generation returns valid job/status.
- Admin route blocks client users.
- Partner route blocks client users.
- Payment verify route rejects invalid transaction.

### Add Environment Validation Job

Create a script:

```bash
npm run check:env
```

It should validate required production env names and fail if missing in deployment contexts.

### Add Secret Hygiene

- Keep TruffleHog.
- Add gitleaks or another secret scanner.
- Scan `.env.example` for accidental real-looking secrets.
- Ensure `.env`, `.env.local`, and `.vercel` stay ignored.

## Package Manager Cleanup

Observed:

- `package-lock.json`
- `bun.lock`
- `.npmrc`
- `Dockerfile.bun`

Risk:

Mixed package managers can cause dependency drift.

Fix:

- Choose npm or bun as the production package manager.
- Align CI, Docker, local scripts, and lockfiles.
- If npm is chosen, keep `package-lock.json` and remove `bun.lock`.
- If bun is chosen, update CI and Docker accordingly.

## Workflow Priority Checklist

- [ ] Fix build command.
- [ ] Exclude imported/temp files from lint.
- [ ] Fix app accessibility lint errors.
- [ ] Generate Prisma migrations.
- [ ] Make schema drift fail CI.
- [ ] Add Playwright smoke tests.
- [ ] Decide npm vs bun and clean lockfiles.
- [ ] Make high-severity audit blocking before production.

