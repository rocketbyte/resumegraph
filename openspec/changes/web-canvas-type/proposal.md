# web-canvas-type

## Why

The tailor wizard redesign (#152) was approved from a design canvas drawn in Plus Jakarta Sans with
slate text and a deeper, calmer blue. The app still uses Nunito (#143), near-black neutral text and a
brighter, more saturated blue, so the built wizard reads softer than the design the owner approved.
The owner wants the canvas's look, and the professional tone (#151) is meant for the whole app, not
one screen.

## What Changes

- **Interface face: Plus Jakarta Sans**, a crisp geometric sans, in place of Nunito, for `apps/web`
  (the app, the share page). Documents keep Source Serif 4.
- **Colours from the canvas**: text `oklch(0.25 0.015 255)` (slate), muted text
  `oklch(0.5 0.015 255)`, accent `oklch(0.48 0.13 256)` with its hover, ink, fill and focus ring
  re-derived at the same hue, hairline `oklch(0.92 0.005 255)` and ground `oklch(0.975 0.004 255)`.
  Light theme only; dark keeps its values.
- The marketing site keeps its own stack (`site.css`); it is not changed here.

## Capabilities

### Modified Capabilities

- `design-system`: the interface face and the accent.

## Impact

- `libs/ui-tokens/src/tokens.css`, `apps/web/index.html`, `apps/web/src/share/main.tsx`,
  `apps/web/src/theme.css` (comments), `docs/design-system.md`.
- No API, data, model or dependency change. No PII.
