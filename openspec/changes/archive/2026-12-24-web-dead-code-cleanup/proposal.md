# web-dead-code-cleanup

## Why

After `web-redesign` (#123) and `web-classic-look-buddy` (#131) the web app carries code nothing
uses: legacy components and their CSS that now render through shadcn, shadcn components that were
added but never imported, translation strings with no caller, two unused dependencies, and a whole
library (`libs/ui-billing`) that serves one component. Dead code costs review time, misleads the
next reader, and some of it still ships in the CSS bundle.

## What Changes

- **Dead components** in `apps/web`: `ui/ChatBubble.tsx` and
  the shadcn `card`, `kbd`, `progress`, `radio-group`, `scroll-area` components; unused type
  re-exports in `ui/index.ts`.
- **Dead CSS**: rules whose selectors only match classes no component renders — the legacy
  `ui-alert`, `ui-badge`, `ui-dialog`, `ui-empty`, `ui-field`, `ui-textarea` styling, the old
  dashboard block in `shell.css`, and feature leftovers (`intake__source*`, `resume-row*`,
  `app-search*`, `profile-start*`, `fmt*`, …).
- **Dependencies**: `@dnd-kit/utilities` (web) and the direct `@google-cloud/storage` v7 (api; the
  code uses firebase-admin's own storage types).
- **`libs/ui-billing` removed**: `OrderSummary` moves into `apps/web/src/features/checkout/`, as
  #123 planned.
- **Translation strings** with no caller removed from `en.json` and `es.json`.
- **OpenSpec housekeeping**: changes marked ✅ in the ROADMAP are archived.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: adds the rule that unused UI code, styles and strings are removed with the
  change that orphans them.

## Non-goals

- Removing the remaining legacy `src/ui` layer (still used by 60+ screens).
- Moving large media (demo videos, social images) out of git.

## Impact

- **Code**: `apps/web` (components, CSS, messages, checkout), `apps/api/package.json`,
  `apps/web/package.json`, root `tsconfig.json`, `eslint.config.mjs`, `pnpm-lock.yaml`;
  `libs/ui-billing` deleted.
- **Roadmap**: `billing-components-lib` (#52, not started) planned to grow `libs/ui-billing` into a
  card shared with marketing; it must be rescoped before it is applied.
- **Bundle**: smaller CSS; no behaviour change.
- **PII / cost**: none.
- **Order**: 132.
