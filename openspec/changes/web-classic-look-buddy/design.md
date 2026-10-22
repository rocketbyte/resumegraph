## Context

`web-redesign` (#123) rebuilt `apps/web` on Tailwind v4 and shadcn/ui and aliased the shadcn theme
variables to `@cvgs/ui-tokens`, so the components wear the product's own look. Its sidebar, though,
kept shadcn's default proportions (16rem, small brand, square primary button), which the owner does
not want: the reference is origin/main's hand-built rail (`shell.css` there).

## Goals / Non-Goals

**Goals:** origin/main's rail, exactly, on the shadcn `Sidebar`; a buddy that tells the candidate what
is happening, cheap enough to show anywhere.

**Non-Goals:** see the proposal.

## Decisions

1. **The rail is styled, not rewritten.** `variant="floating"` gives the inset card; the container
   takes `p-(--app-frame)` and the provider sets `--sidebar-width` to
   `calc(var(--sidebar-w) + 2 * var(--app-frame))`, so the token library still owns the width.
   Every value is a token utility (`text-(--color-brand-ink)`, `bg-(--color-accent-surface)`, …), so
   the rail follows the tokens in both themes. _Alternative:_ restore main's `shell__*` markup and
   CSS; rejected — it would fork the shell from the components and lose the collapse, mobile sheet
   and keyboard handling #123 added.
2. **The collapse handle lives in the sidebar.** Docked on the rail edge and centred vertically, as on
   main; the floating opener in `AppShell` stays for phones only (`md:hidden`).
3. **The buddy is inline SVG + CSS keyframes.** No Lottie, Rive or GIF: zero requests, no runtime,
   ~3 KB. Arm poses are chosen per mood in the component (SVG `d` attributes), not with the CSS `d`
   property, which Safari does not animate; props (laptop, page, bubble, sparks) render only for
   their mood. Keyframes animate `scale`, `translate`, `rotate` and `opacity` only.
4. **Decorative by default.** The buddy sits beside text that carries the meaning (`aria-hidden`);
   a `label` makes it an image when it stands alone. Under `prefers-reduced-motion` it holds its
   mood's pose without moving.
5. **Where it appears**: empty states (via `EmptyState`, so every one gets it), the two long waits of
   tailoring, the interview coach's loading, and translating a saved resume. Small inline spinners in
   buttons and rows stay spinners.

## Risks / Trade-offs

- [`--sidebar-w` changes at narrow breakpoints in legacy CSS] → the rail is a sheet below `md`, so
  the provider width only applies on wide screens.
- [Infinite idle animations cost battery on a page left open] → they are compositor-only and small;
  reduced motion stops them entirely.

## Migration Plan

Visual-only, shipped with the app. Rollback is reverting the commit.

## Open Questions

None.
