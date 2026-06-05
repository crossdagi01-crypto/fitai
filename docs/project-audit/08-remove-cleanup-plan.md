# 08 Remove Cleanup Plan

## Summary

The project contains production code, demo/template code, imported reference repos, screenshots, debug outputs, and generated artifacts. This makes lint noisy, increases cognitive load, and creates accidental security/API surface.

Cleanup should be careful: remove or isolate what is not part of the production app.

## Remove Or Isolate Immediately

### `temp-repos`

Problem:

`temp-repos` contains imported third-party/reference files that are being linted.

Action:

- Move it outside the app directory, or
- Add it to lint/format/build ignore patterns, or
- Keep only curated data files needed by import scripts.

### Debug Screenshots And Text Dumps

Examples:

- `dashboard_inspect.png`
- `dashboard_inspect_direct.png`
- `body_html.txt`
- `body_text.txt`
- `console_logs.txt`
- `failed_inspect.png`
- `verify_*.png`
- `step*.png`

Action:

- Move to `docs/screenshots` if needed for documentation.
- Move to `test-artifacts` and ignore it.
- Delete if obsolete.

### Duplicate Chapa Webhook

File:

- `src/app/api/chapa/webhook/route.ts`

Action:

- Delete or convert to verified handler.

### Mock Product APIs

Files:

- `src/app/api/products/route.ts`
- `src/app/api/products/[id]/route.ts`
- `src/features/products/api/service.ts`
- `src/constants/mock-api.ts`

Action:

- Remove if product management is not a FitLife feature.
- If retained, replace mocks with Prisma and admin auth.

## Remove Or Gate Behind Development

Potential demo routes:

- `/dashboard/forms`
- `/dashboard/kanban`
- `/dashboard/react-query`
- `/dashboard/elements/icons`
- `/dashboard/product`
- `/dashboard/workspaces`

Action:

- Decide if each route is product-critical.
- Gate demos behind a development-only route group or feature flag.
- Remove from production nav.

## Remove Unused Themes

Files:

- `src/styles/themes/*.css`

Action:

- Keep FitLife brand theme.
- Keep one neutral accessible theme.
- Move experimental themes behind dev mode or delete.

## Remove Unsafe Defaults

Examples:

- Hardcoded fallback ledger secret.
- Mock Stripe secret fallback.
- Empty OAuth provider credentials.

Action:

- Fail closed in production.
- Allow mock mode only in development/test.

## Cleanup Priority Checklist

- [ ] Add ignore patterns for `temp-repos`, `scratch`, debug files, and generated artifacts.
- [ ] Delete or secure `/api/chapa/webhook`.
- [ ] Remove or secure mock product routes.
- [ ] Move screenshots/debug text out of repo root.
- [ ] Gate demo dashboard routes behind development mode.
- [ ] Reduce theme set.
- [ ] Remove insecure production fallbacks.

