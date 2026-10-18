# web-tailwind-styles

## Why

`apps/web` styles its interface two ways: shadcn components with Tailwind utilities, and 36
hand-written feature stylesheets (~11k lines) kept in a `legacy` cascade layer since #123. Every
screen therefore has two places its look can come from, class names that only exist to be
targeted by a far-away file, and global rules that leak into components. The legacy layer was
always meant to be temporary.

## What Changes

- Each feature stylesheet is moved into the components that use it as Tailwind utilities, reading
  the design tokens directly (`gap-(--space-4)`, `text-(--color-text-muted)`), and the file is
  deleted. Batches go from small components to whole screens.
- The styling-only wrappers (`Card`, `GlassPanel`, `SidePanel`) take utilities instead of their
  stylesheets.
- Keyframes that utilities cannot express (Avo's animations, the template miniatures' drawing)
  move into `theme.css` as theme animations; nothing else is added there.
- When the last file is gone, the global rules in `styles.css` go with it, and the layer that is
  left holding only the design tokens is named `tokens`.
  The web app keeps `styles.css` (the Tailwind entry) and `theme.css` (the token mapping).
- Each batch is verified by a computed-style comparison of the affected screens before and after.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: the web app is styled with Tailwind utilities only.

## Non-goals

- Visual changes. A batch is done when computed styles match.
- `apps/marketing` (its own static site CSS) and `libs/ui-tokens` (a CSS token library).
- The resume builder's styles (`@resumekit/react`).

## Impact

- **Code**: `apps/web/src/**/*.css` (removed), the components that import them.
- No runtime behaviour, API, data or PII change. CSS output shrinks to the utilities in use.
