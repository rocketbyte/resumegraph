# web-behaviour-tests

## Why

The web suite has grown tests that pin how something is built rather than what a candidate can
do with it: the builder package's DOM structure and class names (`@resumekit/react` has its own
suite and this repo never edits it), CSS text read from disk, source files scanned for strings,
thumbnail markup, and one-assertion specs for thin wrappers over library components. They fail on
harmless refactors, duplicate coverage the route tests already give, and slow the suite without
catching user-facing defects.

## What Changes

- Delete suites that test the builder package or library behaviour: `template.spec.tsx`, the specs
  for `components/ui` wrappers and small app components (`Button`, `Dialog`, `Field`,
  `LoadingState`, `ScoreRing`, `Stepper`, `Dropzone`, `BrandMark`), `theme-tokens.spec.ts`.
- Delete granular helper specs whose behaviour the screens already cover (`relativeTime`,
  `i18n/rich`, `coverLetterText`).
- Remove individual cases that assert class names, layout CSS, source text or builder internals
  from the route and feature suites (`EditResume`, `TemplateRail`, `DocumentCard`, `IntakePanel`,
  `SavedResume`, `OrderSummary`, `CheckoutPayment`, `stylesheets`), and the template-rail cases in
  `EditResume` that repeat `TemplateRail.spec.tsx`.
- Remove cases that police copy or styling, re-test library behaviour (tab arrow keys, menu
  Escape, dialog dismissal), test an internal hook, or scan source files (`Upgrade`, `Upgrade.plans`,
  `AppShell`, `SidebarCollapse`, `PlanChip`, `Resumes`, `ControlRail`, `Preferences`, `Checkout`,
  `DocumentCard`, `StartResumeDialog`).
- Reduce every remaining suite to its minimum: per screen, the main path, its main failure and the
  business rules that screen owns (money, permissions, saving, privacy); per logic module, its core
  rules. Edge-case variations and alternate wordings of a covered rule are removed.
- Keep behaviour tests: routes and flows driven through roles and text, plus unit tests of modules
  with real rules (PII scrubbing, SSE parsing, the theme controller, catalogs, billing transitions).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `monorepo-workspace`: web tests assert behaviour, not implementation.

## Non-goals

- Changing application code.
- Rewriting the remaining suites.

## Impact

- **Code**: spec files under `apps/web/src` only. No runtime, bundle or API change; no PII impact.
