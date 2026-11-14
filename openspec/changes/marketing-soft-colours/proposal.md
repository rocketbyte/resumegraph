# marketing-soft-colours

## Why

The app now wears one primary blue (`web-canvas-type`, #153) while the marketing site still uses the
older brighter blue, saturated feature bands (indigo, violet, coral, forest, teal) and a golden
yellow main button. The owner wants the site to share the app's blue and to swap the strong colours
for softer, more professional ones.

## What Changes

- `--m-brand` and its hover, ink and tint are the app's primary blue family (`oklch(0.48 0.13 256)`).
- Ink and muted text are the app's slate.
- The bold band palette becomes deep, low-chroma tones around that blue: slate blue, sage, steel,
  dusty violet and clay. White text keeps 7:1 or more on each.
- "Build a resume with AI" is the primary blue, not yellow.
- The match and gap verdict colours and the hero's grid tint are softened to the same family.
- In the app's tailor wizard, each resume source keeps its own soft colour tile (blue, green, warm).

## Capabilities

### Modified Capabilities

- `marketing-site`: its colour palette.

## Impact

- `apps/marketing/src/site.css`, `apps/web/src/features/tailor-wizard/ResumeStep.tsx`.
- No content, API, data or PII change.
