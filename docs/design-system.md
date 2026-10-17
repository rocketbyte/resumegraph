# Web design system

The web app (`apps/web`) is built on **Tailwind CSS v4** and **shadcn/ui** with **Base UI**
primitives (`web-redesign`, #123). The marketing site still uses `libs/ui-tokens`.

## The look is the product's tokens

The components are shadcn/ui's (preset `b3dQRyNXeb`: style Vega, Tabler icons), but they wear the
product's own design tokens from `libs/ui-tokens` — the same look the app had before the
component change:

| Setting | Value                                                          |
| ------- | -------------------------------------------------------------- |
| Fonts   | Plus Jakarta Sans (interface), Source Serif 4 (documents)      |
| Colours | azure accent (`--color-accent`), warm neutrals, in both themes |
| Radius  | 14px buttons and rows, 18px cards (`--radius: 14px`)           |
| Icons   | Tabler (`@tabler/icons-react`)                                 |

`apps/web/src/theme.css` maps each shadcn variable (`--primary`, `--background`, …) onto a token
(`--color-accent`, `--color-bg`, …). To change a colour, change the token in
`libs/ui-tokens/src/tokens.css`; the components and the remaining hand-written screens follow
together. The fonts are loaded from Google Fonts in `apps/web/index.html`.

## Working with components

- Components are source files in `apps/web/src/components/ui`, added with
  `pnpm dlx shadcn@4.21.4 add <name>` from `apps/web`. They are ours to edit.
- Class names merge through `cn()` (`src/lib/utils.ts`).
- Dark mode follows the app's preference controller (`data-theme` on `<html>`), mapped to
  Tailwind's `dark:` variant — not shadcn's `.dark` class.
- The resume builder (`@resumekit/react`) is out of scope: Tailwind's base layer was verified
  pixel-identical against all 27 templates.
