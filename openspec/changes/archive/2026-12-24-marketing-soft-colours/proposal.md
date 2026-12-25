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
- In the app's tailor wizard, each resume source has a tile from one cool family (blue, teal,
  indigo): a soft tint at rest, filled with its hue when chosen.
- The home hero, reworked for a visitor who should understand it in a second:
  - Left: the payoff in a blue-to-violet gradient, a shorter lede,
    the three steps ("Paste a job post · Answer a few questions · Download your resume") and an
    arrow on the main action.
  - Right: the first tab is no longer a screenshot. It is a tailored resume drawn by the
    Contemporary template itself (`renderTemplatePaper`), for an invented senior product manager,
    with the posting it was made for, the match it reached (58% to 92%) and what changed floating
    round it. The panel's wash moves to the brand blue with a teal and a violet glow.
  - The tabs are a compact strip; each area has its own hue, a soft tile at rest that fills when
    chosen.
- The masthead is a floating glass bar inset from the screen edges, and the home hero runs up behind
  it, so no white strip cuts a coloured band or sits above the hero. The wordmark and mark are a
  little smaller, and the language switch is a quiet globe-and-code control like the nav links.

## Capabilities

### Modified Capabilities

- `marketing-site`: its colour palette.

## Impact

- `apps/marketing/src/site.css`, `render.ts` (`renderHeroShot`), `locale.ts` (`heroResume`),
  `content.ts` / `content.es.ts` (the hero sample), `index.html` / `es/index.html` (hero copy),
  `apps/web/src/features/tailor-wizard/ResumeStep.tsx`.
- The hero's first screen is markup, so the page no longer loads `shot-resume-*.webp` on first paint.
- No API or data change. The sample person and companies are invented; no PII.
