# web-clean-calm — Design

## Palette (light)

| Token                 | Value                    | Use                                     |
| --------------------- | ------------------------ | --------------------------------------- |
| `--color-bg`          | `oklch(0.975 0.007 255)` | the page ground under `bg-ground`       |
| `--color-surface`     | `#ffffff`                | cards, the sidebar, popovers, fields    |
| `--color-surface-2`   | `#f3f3f5`                | hover and muted fills, the switch track |
| `--color-surface-3`   | `#ececef`                | the current nav row, pressed fills      |
| `--color-surface-4`   | `#e4e4e8`                | the strongest neutral fill              |
| `--color-border`      | `#e6e6ea`                | hairlines: cards, fields, dividers      |
| `--color-text`        | `#18181b`                | text                                    |
| `--color-text-muted`  | `#52525b`                | secondary text (7.7:1 on white)         |
| `--color-text-subtle` | `#71717a`                | tertiary text (4.8:1 on white)          |

The accent stays the product blue. `--color-selected` (accent 9% into the surface) marks the current
nav row, with `--color-accent-ink` text; `--color-hover-tint` (4%) is its hover. shadcn's `--accent` (menu and list hover) maps to the neutral
`surface-2` instead of a blue tint; `accent-surface` (used for the current nav row and the plan
card) maps to neutral `surface-3`.

## The ground

`bg-ground` (a Tailwind `@utility` in `theme.css`) paints the page: `--color-bg`, a 22px graph-paper
dot grid in `--ground-dot` (accent-ink at 13%), a soft accent glow from the top right
(`--ground-glow`) and a faint violet one from the top left (`--ground-glow-2`). It is the product's
own ground rather than a borrowed neutral, painted on elements that do not scroll (the body, the guest
frame, checkout and upgrade), and the sticky page header is translucent with a blur so the texture
runs behind it.

## Type

Figtree (400–700) from Google Fonts, as the current face is loaded; Inter is the first fallback. `PAGE_TITLE` is
`1.5rem/1.2`, semibold, `-0.015em`. Section labels in the sidebar are 11px medium, subtle,
uppercase with `0.06em`.

## Shape

`--radius` (shadcn's base) is 8px, so `rounded-md`≈6px, `rounded-lg`=8px, `rounded-xl`≈11px.
Hand-set radii from the last passes (`rounded-[12px]` on fields, the switch and the views menu) go
back to the scale. Cards: `rounded-xl`, hairline, no resting shadow.
