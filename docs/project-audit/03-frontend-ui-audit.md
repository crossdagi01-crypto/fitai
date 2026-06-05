# 03 Frontend UI Audit

## Summary

The frontend is broad and ambitious. It includes dashboards, onboarding, admin panels, partner screens, meal views, training views, charts, gamification, wallet screens, themes, PWA install prompts, and a large set of reusable UI components.

The most urgent frontend issue is not visual ambition. It is polish and accessibility. Lint currently fails on labels, unlabeled controls, and image usage. These failures matter because the affected areas include onboarding and partner tools.

## Current Strengths

- Large reusable UI component library under `src/components/ui`.
- Radix primitives are used, which gives a strong accessibility foundation when wired correctly.
- Dashboard layout has sidebar, bottom nav, header, info sidebar, and role-aware navigation.
- Theme system exists.
- Data visualizations exist through Recharts.
- Training and meal features are represented with real screens.
- Mobile navigation exists through `BottomNav`.

## Current Frontend Risks

### Accessibility Lint Failures

Observed during `npm run lint`:

- `jsx-a11y/label-has-associated-control`
- `jsx-a11y/control-has-associated-label`

Affected examples:

- `src/features/onboarding/components/steps/step-account.tsx`
- `src/features/onboarding/components/steps/step-activity.tsx`
- `src/features/onboarding/components/steps/step-diet.tsx`
- `src/features/onboarding/components/steps/step-goal.tsx`
- `src/features/onboarding/components/steps/step-schedule.tsx`
- `src/components/partner/marketing-copy-generator.tsx`
- `src/features/admin/components/admin-notifications-client.tsx`

Risk:

- Poor screen reader behavior.
- Broken form usability.
- CI failure.
- Lower professional quality.

Fix:

- Every `<label>` must have `htmlFor` pointing to an input `id`, or wrap the control.
- Every icon-only button needs `aria-label`.
- Every textarea/input in custom layouts must have a programmatic label.
- Add focus-visible states where custom controls are used.

### Next Image Rule Failure

File:

- `src/features/training/components/featured-workout-showcase.tsx`

Problem:

Uses `<img>` where Next lint expects `next/image`.

Fix:

- Replace with `Image` from `next/image`.
- Add width/height or `fill` with a stable container.
- Ensure remote images are allowed in `next.config.ts`.

### Too Many Demo Screens

Potential demo or template sections:

- Products.
- Forms demos.
- React Query demo.
- Kanban.
- Elements/icons gallery.
- Workspace placeholders.

Risk:

- Product feels less focused.
- Routes increase maintenance.
- More surface for bugs and auth mistakes.

Fix:

- Decide which demo modules are part of real product.
- Remove unused routes from nav.
- Move demo modules behind `NODE_ENV === 'development'` or a feature flag.

### Theme System May Be Too Broad

Files:

- `src/styles/themes/*.css`
- `src/components/themes/*`

Risk:

- Many themes can reduce brand consistency.
- Testing visual accessibility across all themes becomes hard.
- Brand identity gets diluted.

Fix:

- Keep a FitLife theme and one accessibility-friendly neutral theme.
- Move experimental themes to development mode.
- Run contrast checks on retained themes.

## UI Improvements To Add

### Onboarding

- Add progress persistence.
- Add field-level validation messages.
- Add accessible step headings.
- Add save-and-resume behavior.
- Add loading state while creating plans.
- Add better error recovery if AI generation fails.

### Dashboard

- Add empty states for missing meal/training/progress data.
- Add skeletons for slow server data.
- Add unified card density.
- Ensure bottom nav does not overlap content on mobile.
- Add role-specific quick actions.

### Training

- Improve exercise logging keyboard flow.
- Add accessible controls for set logging.
- Ensure rest timer is not visually hidden from screen readers.
- Make 3D/body viewers optional on low-power devices.

### Meals

- Improve shopping list grouping.
- Add macro warnings in visible, accessible status text.
- Add food swap confirmation and undo.

### Admin

- Add confirmation modals for destructive actions.
- Add audit log links beside privileged actions.
- Add search, filtering, pagination, and export consistency.

## UI Removals

- Remove unused imported components.
- Remove visual debug files from the repo root.
- Remove demo routes that are not product features.
- Remove theme variants not used by the brand.

## Frontend Priority Checklist

- [ ] Fix all a11y lint errors.
- [ ] Replace flagged `<img>` with `next/image`.
- [ ] Audit mobile dashboard for overlap.
- [ ] Remove unused demo navigation.
- [ ] Reduce theme set or gate experimental themes.
- [ ] Add Playwright visual smoke tests for mobile and desktop.

