# Design: web-design-system

## Context

`apps/web` styles today live in one `styles.css` with a fixed dark palette and per-class rules
(`.left`, `.right`, `.audit`…). Adding four more redesign surfaces on top of that would multiply
copy-pasted color literals and make "add a light theme" a rewrite. This change puts a **token
layer** underneath everything so a theme is a set of variable values and a component is styled
only through those variables.

## Goals / Non-Goals

**Goals**

- Light-first, soft, appealing SaaS aesthetic with a real dark mode.
- One place to rebrand (swap token values → whole app reskins).
- Accessible primitives (focus-visible, contrast ≥ WCAG AA, keyboard, `prefers-reduced-motion`).
- Zero behavior change to the existing tailoring flow — pure presentation.

**Non-Goals**

- Navigation, routing, new screens, marketing/auth pages (later changes).
- A third-party component library.

## Brand & aesthetic direction

Calm, trustworthy, "quietly premium." The candidate is handing us their career history, so the
surface must read as **safe and light**, not flashy. Soft neutrals, generous whitespace, one
confident brand color (indigo/violet) used sparingly for primary action and focus, rounded-but-
not-bubbly corners, and low, diffuse shadows rather than hard borders.

## Design tokens

All tokens are CSS custom properties on `:root` (light) with a `[data-theme="dark"]` override
block. Components reference **only** these variables. Raw palette scales (`--indigo-500`) are
private; **semantic** tokens (`--color-accent`) are what components use.

### Color — palette scales (private)

```
--indigo-50:#eef1ff  --indigo-100:#e0e5ff  --indigo-200:#c7d0ff  --indigo-300:#a5b2ff
--indigo-400:#8190fb  --indigo-500:#6366f1  --indigo-600:#5145e5  --indigo-700:#4338ca
--neutral-0:#ffffff   --neutral-50:#f8fafc  --neutral-100:#f1f5f9  --neutral-200:#e2e8f0
--neutral-300:#cbd5e1 --neutral-400:#94a3b8 --neutral-500:#64748b --neutral-600:#475569
--neutral-700:#334155 --neutral-800:#1e293b --neutral-900:#0f172a --neutral-950:#0b1120
--green-500:#22c55e   --amber-500:#f59e0b   --red-500:#ef4444     --red-600:#dc2626
```

### Color — semantic tokens (light default)

```
--color-bg:            var(--neutral-50)    /* app canvas */
--color-surface:       var(--neutral-0)     /* cards, panels */
--color-surface-2:     var(--neutral-100)   /* insets, subtle fills, dropzone */
--color-border:        var(--neutral-200)
--color-border-strong: var(--neutral-300)
--color-text:          var(--neutral-900)
--color-text-muted:    var(--neutral-500)
--color-text-subtle:   var(--neutral-400)
--color-accent:        var(--indigo-600)
--color-accent-hover:  var(--indigo-700)
--color-accent-weak:   var(--indigo-50)     /* accent-tinted fills */
--color-on-accent:     var(--neutral-0)
--color-focus-ring:    var(--indigo-400)
--color-success:       var(--green-500)
--color-warning:       var(--amber-500)
--color-danger:        var(--red-600)
--color-danger-weak:   #fef2f2
```

### Color — dark overrides (`[data-theme="dark"]`)

```
--color-bg:            var(--neutral-950)
--color-surface:       var(--neutral-900)
--color-surface-2:     var(--neutral-800)
--color-border:        #23324a
--color-border-strong: var(--neutral-700)
--color-text:          var(--neutral-100)
--color-text-muted:    var(--neutral-400)
--color-text-subtle:   var(--neutral-500)
--color-accent:        var(--indigo-500)
--color-accent-hover:  var(--indigo-400)
--color-accent-weak:   #1c1f4a
--color-on-accent:     var(--neutral-0)
--color-focus-ring:    var(--indigo-400)
--color-danger-weak:   #2a1416
```

### Typography

```
--font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
--font-mono: ui-monospace, "SF Mono", "JetBrains Mono", monospace;
```

Type scale (1.250 major-third), line-heights, weights:

```
--text-xs:.75rem/1.5   --text-sm:.875rem/1.5   --text-base:1rem/1.6
--text-lg:1.125rem/1.5 --text-xl:1.375rem/1.35 --text-2xl:1.75rem/1.25
--text-3xl:2.25rem/1.2 --text-4xl:3rem/1.1
--weight-normal:400 --weight-medium:500 --weight-semibold:600 --weight-bold:700
```

Font ships **self-hosted** (no external CDN request); `font-display: swap`; a system-font
fallback stack means text renders before the webfont loads.

### Spacing, radius, elevation, motion

```
Space (4px base):  --space-1:.25rem  -2:.5rem  -3:.75rem  -4:1rem  -5:1.5rem  -6:2rem  -8:3rem  -12:6rem
Radius:            --radius-sm:6px  --radius-md:10px  --radius-lg:14px  --radius-xl:20px  --radius-full:999px
Elevation (light): --shadow-sm:0 1px 2px rgba(15,23,42,.06)
                   --shadow-md:0 4px 12px rgba(15,23,42,.08)
                   --shadow-lg:0 12px 32px rgba(15,23,42,.12)
Elevation (dark):  shadows use rgba(0,0,0,.4/.5) and a 1px hairline border for separation
Motion:            --ease-out:cubic-bezier(.16,1,.3,1)  --dur-fast:120ms  --dur-base:200ms  --dur-slow:320ms
Layout:            --container-max:1200px  --sidebar-w:260px  --topbar-h:60px
```

Under `prefers-reduced-motion: reduce`, all durations collapse to `0ms` and transforms are
disabled; only opacity changes remain.

## Theming mechanism

- **Resolution order:** explicit persisted choice → else OS `prefers-color-scheme` → else light.
- The document root carries `data-theme="light" | "dark"`. When the user picks **System**, the
  attribute tracks the OS and updates live via a `matchMedia('(prefers-color-scheme: dark)')`
  listener; when they pick Light/Dark explicitly, the media listener is ignored.
- `color-scheme: light dark` is set so native form controls/scrollbars match.
- A tiny inline boot script sets `data-theme` **before first paint** to avoid a flash of the
  wrong theme (FOUC). The persisted key is `cvgs.theme` in `localStorage`, value
  `light|dark|system`.
- `themeController` (UI-free): `get(): 'light'|'dark'|'system'`, `set(pref)`, `resolved():
'light'|'dark'`, `subscribe(cb)`. The `ThemeToggle` primitive is the only UI over it, so the
  rest of the app (and tests) never touch `localStorage`/`matchMedia` directly.

## Primitive components

Each is a thin, typed React component, styled from tokens, with `forwardRef` where a DOM ref is
useful. All interactive primitives show a visible `:focus-visible` ring (`--color-focus-ring`,
2px offset) and meet AA contrast in both themes.

| Primitive            | Anatomy / variants                                                                                                                                                                                                    |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`             | variants `primary` (accent fill), `secondary` (surface + border), `ghost` (text only), `danger`; sizes `sm/md/lg`; `loading` (spinner, disabled); `iconLeft/iconRight` slots; full focus/hover/active/disabled states |
| `Input` / `Textarea` | label via `Field`; states default/focus/invalid/disabled; `--color-surface` bg, border → accent on focus; invalid → danger border + message                                                                           |
| `Field`              | wraps a label, control, optional hint, and error text with the right `aria-describedby`/`aria-invalid` wiring                                                                                                         |
| `Card`               | `--color-surface`, `--radius-lg`, `--shadow-sm`, optional header/footer slots and `interactive` (hover lift) variant                                                                                                  |
| `Badge`              | tones `neutral/accent/success/warning/danger`; used for match score, ATS status, plan                                                                                                                                 |
| `Alert` / `Toast`    | inline `Alert` (info/success/warning/danger) and a transient `Toast` region (`aria-live="polite"`)                                                                                                                    |
| `Spinner`            | size-scalable, `role="status"` with visually-hidden label                                                                                                                                                             |
| `Dropzone`           | drag/drop + click-to-browse file input; drag-over, file-selected, and error states; accessible label + keyboard activation                                                                                            |
| `Avatar`             | initials fallback, image, sizes; used in the account menu (#16)                                                                                                                                                       |
| `Tabs`               | roving-tabindex, `role="tablist"`; used for Sign in / Create account (#15)                                                                                                                                            |
| `Dialog`             | focus-trapped modal over a scrim; ESC + overlay close; `aria-modal`; used for confirms (#16/#17)                                                                                                                      |
| `ThemeToggle`        | segmented Light/System/Dark control bound to `themeController`                                                                                                                                                        |

Primitives live in `apps/web/src/ui/`. They import nothing beyond React and a shared
`cx` class-name helper; **no** color literals in component CSS/modules — only `var(--…)`.

## File plan

```
apps/web/src/ui/tokens.css        # :root light tokens + [data-theme="dark"] overrides + base reset
apps/web/src/ui/theme.ts          # themeController (get/set/resolved/subscribe) + boot snippet
apps/web/src/ui/*.tsx (+ .module.css)  # the primitives above
apps/web/src/ui/index.ts          # barrel export
apps/web/src/styles.css           # trimmed to import tokens.css + minimal globals
apps/web/index.html               # inline pre-paint theme boot script
apps/web/src/app/app.tsx, components/*  # re-skinned onto primitives (behavior unchanged)
```

## Decisions

- **CSS custom properties, not a CSS-in-JS runtime.** Zero runtime cost, native theming via one
  attribute, works with the pre-paint boot script. Vite already bundles CSS.
- **Semantic tokens over raw palette in components.** A rebrand or a new theme edits token
  values only; no component changes. This is the "brandable" requirement made concrete.
- **Local primitives over a UI framework.** Keeps the bundle lean on Firebase Hosting, keeps the
  brand fully ours, and avoids a heavy dependency for ~12 small components. Web → core is the
  only allowed internal dependency; primitives add no internal imports.
- **Pre-paint theme boot to kill FOUC.** A dark-mode user must never see a white flash; the
  inline script runs before React and before first paint.
- **`system` is a real third state.** Respecting the OS is the light-first, low-friction default;
  an explicit choice always wins and disables OS tracking.

## Risks / Trade-offs

- [Re-skin regressions] → the tailoring flow's behavior is covered by existing `useRun`/SSE
  tests, which are presentation-agnostic and stay green; the re-skin only swaps markup/classes.
- [Contrast in dark mode] → token values chosen and to be spot-checked for AA on text and
  interactive states; accent shifts to `indigo-500` on dark for legibility on deep surfaces.
- [Webfont weight] → self-hosted subset + `font-display: swap` + system fallback, so no blocking
  request and no layout shift beyond the swap.

## Migration Plan

Additive: introduce `ui/` and `tokens.css`, then re-skin `app.tsx`/components and delete the
superseded rules from `styles.css`. No data, no API, no routes. Rollback = restore the old
`styles.css` and revert component markup; tokens/`ui/` can remain unused without effect.
