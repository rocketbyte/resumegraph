# web-redesign

## Why

The web app's interface is hand-built: about twenty primitives in `apps/web/src/ui`, a shared
`@cvgs/ui-billing` component, and roughly 3,300 lines of bespoke CSS across the shell and the
features, styled against `@cvgs/ui-tokens`. Every new surface — the job-search tracker (#124 on)
most recently — has meant writing another dialog, menu, drawer or select from scratch, with its own
focus handling and its own styling to keep in step. That is slow to build, easy to get subtly wrong
for keyboard and screen-reader users, and it has not produced a look the owner wants to keep.

The owner wants a **better design**, not the current one preserved, and is happy to take a
library's styling where it is better. The established 2026 practice for a React app is Tailwind CSS
v4 plus **shadcn/ui**: components copied into the repo and owned, built on accessible primitives
(**Base UI** is shadcn's default since July 2026), themed through CSS variables, and installed from a
**preset** that fixes the whole visual language in one step.

## What Changes

- **A new visual language from one preset** — `b3dQRyNXeb`, chosen by the owner: shadcn style
  **Vega**, base colour **Mauve**, theme **Sky**, **Inter** for text and **Geist** for headings,
  **Tabler** icons, default radius, inverted menus with a subtle accent, **Teal** charts. Primitives:
  **Base UI**.
- **Tailwind CSS v4** in `apps/web` (Vite plugin), with shadcn's theme variables as the only design
  tokens the web app reads. Dark mode keeps the existing preference controller (`data-theme`), mapped
  to Tailwind's `dark:` variant.
- **Every component of the web app is replaced** by shadcn/ui components or compositions of them:
  the shell (shadcn `Sidebar` with collapsible icon rail and mobile sheet), menus (`DropdownMenu`),
  dialogs (`Dialog`, `AlertDialog`), side panels and drawers (`Sheet`), forms (`Field`, `Input`,
  `Textarea`, `Select`, `RadioGroup`, `Checkbox`), `Tabs`, `Badge`, `Card`, `Alert`, toasts
  (`Sonner`), `Skeleton`/`Spinner`, `Avatar`, `Tooltip`, `ToggleGroup`, `Empty`. App-specific shapes
  the library lacks (score ring, stepper, dropzone, chat bubble) are rebuilt as small compositions
  on the same theme.
- **Every screen is restyled**: sign-in and sign-up, the document library, cover letters, the
  tailoring flow and interview dialog, the career profile's chrome, settings and preferences, plans,
  checkout and billing, translation, and the applications board (#124's surface so far).
- **The old layer is removed**: `apps/web/src/ui`, the feature stylesheets it served, and
  `@cvgs/ui-billing` (its order summary becomes an app component). `apps/web` stops importing
  `@cvgs/ui-tokens`.
- **Self-hosted fonts** (Inter, Geist) and icons as React components, so the CSP stays
  `font-src 'self'` and nothing renders from a third-party host.

## Scope

- **In:** everything `apps/web` renders around the resume builder.
- **Out — the resume builder.** `@resumekit/react` (templates, the editing kit, the paginator, the
  document canvas) is a separate, public package (`rocketbyte/resumekit`) and is not restyled here.
  The screens that host it — the editor, the saved resume, the letter sheet — get new chrome
  (header, toolbars, panels) while the document inside renders exactly as before.
- **Out — the marketing site.** `apps/marketing` keeps `@cvgs/ui-tokens` and its light palette
  until a change of its own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `design-system`: tokens come from the shadcn theme in `apps/web` (the shared token library serves
  the marketing site only); the primitive set is shadcn/ui on Base UI with the chosen preset.

## Impact

- `apps/web`: Tailwind v4 (`@tailwindcss/vite`), `components.json`, `src/components/ui/*` (shadcn),
  `src/lib/utils.ts` (`cn`), `@base-ui/react`, `@tabler/icons-react`, `@fontsource-variable/inter`,
  `@fontsource-variable/geist`, `sonner`; every screen and feature component; tests updated to the
  new markup (roles and labels, not class names).
- `libs/ui-billing`: removed once its consumer moves; `libs/ui-tokens`: unchanged, marketing only.
- `firebase.json` CSP: unchanged (fonts and icons are self-hosted).
- No API, schema or port changes. **Zero LLM spend; no PII impact.**
- Risk: Tailwind's base layer (preflight) must not alter the resume document — the builder's own
  CSS is unlayered and wins where it sets a property, and a visual check of the editor and saved
  resume is a task (`design.md`).

## Non-goals

- Changing any behaviour, copy, route or API. A screen does what it did; it looks different.
- Restyling `@resumekit/react` or the marketing site.
- New features. The tracker's remaining work (#124) continues after this, on the new components.
