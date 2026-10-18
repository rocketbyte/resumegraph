# web-clean-calm

## Why

The web app's look grew by accretion: a warm cream-and-blue palette tuned in passes, a soft rounded
display face, 12–18px radii, blue-tinted fills for hover and selection, glowing pills and
hand-picked sizes per screen. The owner reviewed it and found the colours, spacing, typography and
components inconsistent — "the app looks ugly". The direction chosen is **clean and calm**: one
neutral grey scale, a single accent used sparingly, a crisper interface face, tighter radii and
hairlines instead of shadows, so every screen reads as one family.

## What Changes

- **Colour.** Surfaces, fills and borders become one neutral grey scale. The page ground is the
  product's own: a faint accent light with a graph-paper dot grid and a soft glow (`bg-ground`). The accent blue stays for primary actions, links, focus and progress;
  hover and selection use neutral fills, and the current navigation row a light accent tint
  (`--color-selected`).
- **Type.** The interface face becomes Figtree — warm, open letterforms that stay crisp at UI
  sizes (documents keep Source Serif 4). Page titles are
  24px semibold with slight negative tracking; body text 14px.
- **Shape.** Radii tighten to 6px (small), 8px (controls), 12px (cards and panels). Cards are
  outlined by a hairline and carry no resting shadow.
- **Components.** Buttons, inputs, selects, the segmented switch, menus and cards share one size
  and radius vocabulary; the sidebar's tailor action is a regular primary button, not a glowing
  pill.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: the web app's look is one calm family (neutral scale, single accent, Figtree,
  tight radii, hairlines).

## Impact

- `libs/ui-tokens` (colour, type and radius values), `apps/web/index.html` (font),
  `apps/web/src/theme.css` (shadcn mapping), `components/ui/*` and a handful of screen classes.
- `apps/marketing` keeps its own type and palette (`site.css` defines its own font stack).
- No PII, data or API change.

## Non-goals

- Layout restructuring: the floating sidebar, page headers and the white page experiment that was
  reverted stay as they are.
- The resume builder's templates (`@resumekit/react`).
- Dark theme retuning beyond what the shared mappings change.
