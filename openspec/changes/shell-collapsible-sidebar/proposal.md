# shell-collapsible-sidebar

## Why

The shell's sidebar is a fixed `280px` column. On a laptop that is a fifth of
the window spent on navigation the candidate has already learned, and the editor
— the screen the product exists for — is the one that can least afford it: it
already gives `17rem` to the control rail and needs the rest for a US-Letter
page it renders at real size.

The behaviour worth having is the one a mature sidebar has: collapse it to an
icon rail, keep it collapsed, and toggle it from the keyboard. That is what
`shadcn/ui`'s sidebar provides and the reason this change was proposed as
"adopt shadcn".

**It does not adopt shadcn, and the reason is a measurement rather than a
preference.** shadcn components are Tailwind utility classes — its
`components.json` requires a `tailwind` block and its theming is `@theme
inline`. This app has no Tailwind and a complete, applied design system:
`libs/ui-tokens` (261 lines), `apps/web/src/ui/primitives.css` (925 lines), and
twenty components, all owned by `web-design-system` (#14). Installing the
shadcn sidebar means shipping **a second styling system**, and making it look
like today's menu means overriding nearly all of its tokens — inheriting the
dependency stack to arrive back at the design already in the repo.

So this change takes the **behaviour** and leaves the library.

**The security and performance review that gated this change is recorded in
`design.md`, decision 1**, including the finding that every package involved is
advisory-clean — the objection is not safety, it is that the app would carry two
answers to the same question.

## What Changes

- **The sidebar collapses to an icon rail** on wide viewports: brand mark,
  section icons, and the account avatar, with labels withdrawn. The expanded
  state is **pixel-identical to today** — this change adds a state, it does not
  restyle the one that exists.

- **The choice persists** across reloads, on the device, the same way the theme
  preference already does.

- **A keyboard shortcut toggles it**, and a control in the top bar does the
  same, so the affordance is discoverable without knowing the shortcut.

- **Every collapsed row keeps an accessible name.** A rail of unlabelled icons
  is the failure mode of this pattern; the label leaves the screen, not the
  accessibility tree.

- **The narrow-viewport drawer is untouched.** It already exists below `900px`
  and already works; collapsing is a wide-viewport idea and does not apply where
  the sidebar is a drawer.

- **No new dependency.** The rail is built from the tokens and primitives the
  app already has, so the shipped bundle does not grow.

## Non-goals

- **No Tailwind, no shadcn CLI, no Radix.** See `design.md`, decision 1. A
  separate question — whether Radix should back the components where
  accessibility is genuinely hard (`Dialog`, `Tabs`, `SegmentedControl`, the
  download menu) — is real and is **not** answered here.

- **No restyle.** Colours, spacing, type, the active-section treatment and the
  plan chip stay exactly as they are. A candidate who never collapses the
  sidebar SHALL NOT be able to tell this change happened.

- **No change to what the sidebar contains.** Same sections, same order, same
  rules about entries that lead nowhere.

- **No account-level preference.** The collapsed state is device-local, like the
  theme — a candidate on a laptop and a candidate on a desktop want different
  answers, and syncing it would make one of them wrong.

- **No LLM call, no endpoint, no schema change, no migration.**

## Capabilities

### Modified Capabilities

- `app-shell`: the sidebar SHALL be collapsible to an icon rail on wide
  viewports, the choice SHALL persist on the device, it SHALL be reachable by
  both a control and a keyboard shortcut, and every entry SHALL keep its
  accessible name when its label is withdrawn.

## Impact

**Code**

- `apps/web/src/shell/Sidebar.tsx` — the rail state and the collapsed rendering.
- `apps/web/src/shell/AppShell.tsx` — holds the state and passes it down;
  already holds `drawerOpen`, so this is the same shape of change.
- `apps/web/src/shell/TopBar.tsx` — the toggle control.
- `apps/web/src/shell/shell.css` — the collapsed track width and the rules that
  withdraw the labels. The expanded rules are not edited.
- `apps/web/src/shell/sidebarState.ts` — **new**, small: read, write, and
  default the persisted flag behind one module, exactly as `ui/theme.ts` already
  does for the appearance preference, so nothing else in the app touches
  `localStorage`.

**Contracts and data**

- None. No schema, endpoint, or stored-document change. The persisted flag is a
  browser-local string under its own key.

**Cost**

- **Zero LLM spend change.**

**PII**

- None. The flag is a boolean about layout; it carries no account identifier and
  is never sent anywhere.

**Bundle**

- **No new dependency, so no growth.** For contrast, the reviewed alternative
  would have added `tailwindcss`, `radix-ui`, `class-variance-authority`,
  `clsx`, `tailwind-merge` and `lucide-react` (29.73 MB unpacked) against a
  current build of 875 KB.

**Risk**

- **An icon rail without accessible names is worse than no rail.** The one
  requirement in this change that is not about layout exists for that, and is
  held by a scenario rather than by review.
- **`--sidebar-w` is read by more than the sidebar.** The shell grid, the
  narrow-viewport drawer and at least one editor rule resolve against it, so the
  collapsed width has to be a change to that token's value rather than a second
  width declared somewhere else. Stated in `design.md`, decision 3.
- **A persisted flag can strand a candidate.** If the rail is collapsed and the
  toggle is ever unreachable, the labels never come back. The toggle lives in
  the top bar, which is present on every authenticated screen.
