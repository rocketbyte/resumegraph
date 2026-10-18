# web-maintainability-foundations

## Why

The web app is harder to change than it needs to be. `api.ts` is one 1,378-line file holding the
HTTP helpers and ten unrelated clients; two class-name helpers (`cx` and `cn`) do the same job;
and lint passes with 30 warnings — mostly non-null assertions — so new ones arrive unnoticed. This
is the first of four maintainability phases (then: one component library, splitting oversized
screens, CSS to utilities).

## What Changes

- **`api.ts` split by domain** into `src/api/` — `http` (base URLs, auth headers, request
  helpers, shared errors), `account`, `billing`, `resumes`, `translation`, `careerProfile`,
  `templates`, `blankRun`, `coverLetters`, `tailor`, `applications`. `api.ts` stays as the one
  import point, re-exporting them, so no caller changes.
- **One class-name helper**: `cn` (`@/lib/utils`) everywhere; `ui/cx.ts` removed.
- **Zero lint warnings**, and the web lint target fails on any warning (`--max-warnings=0`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `monorepo-workspace`: the web app's lint treats warnings as failures.

## Non-goals

- Behaviour changes: requests, errors and UI stay exactly as they are.
- Migrating the legacy `src/ui` components or CSS (later phases).

## Impact

- **Code**: `apps/web/src/api.ts` → `apps/web/src/api/*`, every `cx(` call site, files with lint
  warnings, `apps/web/package.json` (lint options).
- **Dependencies, adapters, ports, PII, cost**: none.
- **Order**: 133, after `web-dead-code-cleanup` (#132).
