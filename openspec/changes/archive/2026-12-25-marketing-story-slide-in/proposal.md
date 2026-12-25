## Why

The home page's product story is four steps: "Every application, at a glance", "A resume made for this job", "The letter, without the blank page" and "Prove what you know". On a large screen they already alternate sides, but they stand still while the visitor scrolls, so the section reads as one long block. The owner wants each step to arrive softly, one from the left and the next from the right, so that the eye follows the story step by step.

The site once raised and faded each screen as it scrolled in, and later switched that off ("Still: no rise or fade as the screens scroll in" in `site.css`). This change replaces that decision on purpose, with a sideways movement.

## What Changes

- Each story step slides in and fades in as it scrolls into view. The first and third come from the left, the second and fourth from the right.
- A step's text and its product screen move together, as one step.
- The movement is short and eases to a stop. On a phone it is shorter still.
- Visitors who ask for reduced motion, and browsers without scroll-driven animation, get the steps in place and complete, as today.
- The unused rules left from the earlier effects (`shot-rise`, `card-land` and what switches them off) are removed.

## Non-goals

- No change to the steps' words, order, screens or layout, in English or Spanish.
- No animation on the hero, pricing, gallery or any other section or page.
- No script, animation library or new dependency.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `marketing-site`: the home page's story steps gain an entrance that alternates sides, with rules for reduced motion, unsupported browsers and layout.

## Impact

- **Code**: `apps/marketing/src/site.css`, and `apps/marketing/src/render.spec.ts` for its tests. The comment above `renderStory` in `render.ts` is corrected: it still describes sticky cards. No markup change.
- **Content security policy**: unchanged. There is no new script or inline style.
- **Cost and personal data**: no LLM call and no personal data.
- **Depends on**: nothing.
