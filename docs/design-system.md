# Web design system

The web app (`apps/web`) is built on **Tailwind CSS v4** and **shadcn/ui** with **Base UI**
primitives (`web-redesign`, #123). The marketing site still uses `libs/ui-tokens`.

## The look is the product's tokens

The components are shadcn/ui's (preset `b3dQRyNXeb`: style Vega, Tabler icons), wearing the
product's own design tokens from `libs/ui-tokens`. The look is **clean, calm and soft**
(`web-clean-calm`, #138; `web-soft-look`, #143):

| Setting | Value                                                                                                 |
| ------- | ----------------------------------------------------------------------------------------------------- |
| Fonts   | Nunito (interface), Source Serif 4 (documents)                                                        |
| Colours | one soft neutral grey scale; the accent blue for actions, links and focus; violet `spark` for AI work |
| Radius  | 6px small, 8px controls, 10px rows and buttons (`--radius: 10px`), 14px cards, 16px panels            |
| Depth   | light hairline borders; no resting shadow on cards                                                    |
| Motion  | one gentle curve (`--ease-out`), 160 / 240 / 360ms                                                    |
| Layout  | every page centred at `--container-wide` (`PAGE`), Applications' width                                |
| Icons   | Tabler (`@tabler/icons-react`)                                                                        |

The page ground is `bg-ground`: a faint accent light with a graph-paper dot grid and a soft accent
glow, the product's own rather than a borrowed neutral. Paint a full-page screen with `bg-ground`,
never a flat colour. Hover and selection in controls use neutral fills (`surface-2`, `surface-3`). The current navigation
row is the one tinted state: `--color-selected` (the accent mixed 9% into the surface) with accent-ink
text and an accent icon; `--color-hover-tint` is the fainter hover beside it. Page titles are 24px semibold (`PAGE_TITLE`).

`apps/web/src/theme.css` maps each shadcn variable (`--primary`, `--background`, …) onto a token
(`--color-accent`, `--color-bg`, …). To change a colour, change the token in
`libs/ui-tokens/src/tokens.css`; every component follows. The fonts are loaded from Google Fonts in `apps/web/index.html`.

## Working with components

- Components are source files in `apps/web/src/components/ui`, added with
  `pnpm dlx shadcn@4.21.4 add <name>` from `apps/web`. They are ours to edit.
- There is one component library (`web-one-component-library`, #134): `components/ui` holds the
  shadcn/Base UI components; `components/` holds app components composed from them (`EmptyState`,
  `LoadingState`, `Dropzone` on `react-dropzone`, `Stepper`, `ScoreRing`, `BrandMark`, `SidePanel`,
  `ThemeToggle`). Icons are Tabler components imported directly, toasts are sonner, and the theme
  controller is `lib/theme.ts`. Do not add a second API over a library component or hand-roll
  behaviour a library provides (menus, popovers, tabs, dismissal, toasts).
- Class names merge through `cn()` (`src/lib/utils.ts`).
- Styling is utilities only (`web-tailwind-styles`, #137). The app has two stylesheets:
  `styles.css` (the entry: theme, tokens, the resume's typefaces) and `theme.css` (the token
  mapping, theme animations, the base layer). A component never imports a stylesheet of its own.
  - Values come from the tokens: `gap-(--space-4)`, `text-(length:--text-sm)`,
    `text-(--color-text-muted)`. `--space-N` is not Tailwind's spacing scale.
  - A keyframe animation is a `--animate-*` theme entry in `theme.css`, used as `animate-*`.
  - A long or shared class list is a constant beside its component (`PAGE` in
    `components/page.ts`, `SHELL_MAIN` in `shell/shellStyles.ts`), written as a plain string so
    Tailwind's scanner sees every class — never assembled from template pieces.
  - A parent that styles a child it does not render finds it by `data-slot`
    (`has-[[data-slot=side-panel]]:…`), not by a class name.
  - Breakpoints in one rule set use one unit (`max-[56.25rem]`, not a mix of px and rem), or
    Tailwind cannot order them.
- Dark mode follows the app's preference controller (`data-theme` on `<html>`), mapped to
  Tailwind's `dark:` variant — not shadcn's `.dark` class.
- The resume builder (`@resumekit/react`) is out of scope: Tailwind's base layer was verified
  pixel-identical against all 27 templates.

## The rail

The navigation rail is the shadcn `Sidebar` (`variant="floating"`) drawn as the classic rail
(`web-classic-look-buddy`, #131): a surface card inset by `--app-frame`, `--sidebar-w` wide, the
brand mark and "Resume Graph" at `--text-xl`, "Tailor to a job" as an accent pill, uppercase groups
with a rule, the current row on `--color-accent-surface`, the plan and account as one card, and the
collapse handle docked on the rail's edge. Style it with token utilities in `shell/Sidebar.tsx`.

## The buddy

`components/buddy/Buddy.tsx` is an animated character that shows what the app is doing. Three are
drawn with the same moods: `Avo.tsx`, an avocado; `Ari.tsx`, a career coach drawn as a man (azure
blazer, violet tie, round glasses); and `Mole.tsx`, a mole dressed like a person. `Buddy` renders
the one in use — Avo (`web-coach-buddy`, #144). The laptop, desk, notepad and the other props are
shared (`props.tsx`), drawn on the same 140×140 canvas so every body lines up with them.

**The buddy only coaches**, and only in the app: the marketing site doesn't show it.

**The marketing site is bolder than the app.** It adds strong colour bands on top of the brand blue: indigo, forest, amber, violet and coral, defined as `--m-*` values at the end of `site.css`. A band sets its own `--m-*` values, and white cards sit on it. It is on screen in the tailoring wizard and the interview coach, where
it does the work with the candidate, and nowhere else: not on empty states, errors, money (plans,
checkout), the resume editor, or anything small. One per screen. Pick the mood for the moment:

| Mood        | Scene                                     | Where it is used                              |
| ----------- | ----------------------------------------- | --------------------------------------------- |
| `greeting`  | sways, smiling eyes, waves with a twinkle | the coach's welcome                           |
| `thinking`  | thought bubble                            | the wizard analysing a posting                |
| `idle`      | breathes and blinks                       | beside the coach's question, before an answer |
| `writing`   | pencil on a notepad, tongue out           | while the candidate answers the coach         |
| `hustle`    | headband, lifting a document box          | the coach and the wizard writing the resume   |
| `celebrate` | jumps with sparks                         | the wizard's resume is ready                  |

`wave`, `typing`, `working` and `office` are drawn and unused.

`EmptyState` takes an `icon` (the section's Tabler icon, as in its sidebar row) rather than the
buddy: the words say what to do, and the icon says where you are.

The buddy is also the **interview coach** (`InterviewDialog`): it greets the candidate on the brief, asks
each question from a speech bubble, takes notes (`working`) once an answer is under way, and types
while the resume is written.

It is inline SVG with CSS keyframes on `transform`/`opacity` — no library, no request — and holds
still under reduced motion. It is decorative: put it beside the words that say what is happening, or
pass `label` when it stands alone. Small inline spinners (in buttons, rows) stay `Loader`.
