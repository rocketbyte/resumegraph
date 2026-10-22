# Design — shell-collapsible-sidebar

## Context

The sidebar is a fixed `280px` column carrying five destinations a returning
candidate already knows. The request was to adopt `shadcn/ui` — specifically its
sidebar — while changing as little as possible and leaving the menu looking
exactly as it does.

Those three things cannot all be true at once, and establishing that was the
first piece of work.

## Goals / Non-Goals

**Goals**

- The behaviour a mature sidebar has: collapse to icons, stay collapsed, toggle
  from the keyboard.
- The expanded sidebar unchanged, to the pixel.
- No new dependency.

**Non-Goals**

- Tailwind, the shadcn CLI, Radix. See decision 1.
- Any restyle, or any change to what the sidebar contains.
- Syncing the state to the account.

## Decisions

### 1. The review that says no to shadcn — and what it does not say no to

The brief asked for this to be checked before adopting anything. It was, with
data rather than impressions.

**Security: clean.** Every package `shadcn init` would install returns zero
advisories from the npm registry's bulk advisory endpoint:

| Package                    | Version | Advisories |
| -------------------------- | ------- | ---------- |
| `tailwindcss`              | 4.3.3   | none       |
| `radix-ui`                 | 1.6.7   | none       |
| `class-variance-authority` | 0.7.1   | none       |
| `clsx`                     | 2.1.1   | none       |
| `tailwind-merge`           | 3.6.0   | none       |
| `lucide-react`             | 1.30.0  | none       |

shadcn is also **not a runtime dependency** — the CLI copies source into the
repo — so there is no library that can be compromised after the fact. The one
real supply-chain surface is the CLI itself: `pnpm dlx shadcn@latest` executes
unpinned remote code that rewrites CSS and writes config. Pinning the version
and reading the diff answers that, and it is a normal precaution rather than a
reason to refuse.

**Performance: not the deciding factor either.** `lucide-react` is 29.73 MB
unpacked but tree-shakes per icon; Tailwind emits only the classes used;
`tailwind-merge` (0.97 MB) runs on every `cn()` call but is not hot. Against a
current build of 875 KB, an honest estimate is "noticeable but survivable".

**The actual objection is duplication.** shadcn components ARE Tailwind utility
classes — `components.json` requires a `tailwind` block and theming is `@theme
inline`. There is no shadcn sidebar without Tailwind. This app has:

```
libs/ui-tokens/src/tokens.css       261 lines
apps/web/src/ui/primitives.css      925 lines
apps/web/src/ui/                     20 components
apps/web/src/shell/Sidebar.tsx      206 lines + 26 CSS rules
```

all owned by `web-design-system` (#14), applied and archived. Adopting shadcn
ships a second styling system; making its sidebar look like this one means
overriding nearly all of its tokens. The endpoint is the design already in the
repo, reached by way of six dependencies and a build-tool change.

_What this decision does NOT say._ It does not say Radix is wrong. `Dialog`,
`Tabs`, `SegmentedControl` and the download menu are hand-rolled here, and
focus-trapping, roving tabindex and collision-aware positioning are genuinely
hard to get right. Radix is `0.1 MB`, needs no Tailwind, and would sit under
the existing class names. That is a real question and this change deliberately
leaves it open rather than smuggling it in.

### 2. Collapse is a wide-viewport idea

Below `900px` the sidebar is already a drawer: off-canvas, opened from the top
bar, closed on navigate. That is the small-screen answer and it works.

Collapsing to an icon rail solves a different problem — a permanent column
spending horizontal space on a wide screen — so it applies only where the
sidebar is a column. Below the breakpoint the collapsed flag is ignored rather
than reinterpreted.

_What this costs:_ two behaviours in one component. The alternative — one
"narrow" mode serving both — would make the drawer an icon rail on a phone,
which is a worse phone experience and not what the drawer is for.

### 3. The collapsed width is the token, not a second width

`--sidebar-w` is not private to the sidebar. The shell's grid resolves against
it, the drawer's transform uses it, and the editor's layout reads it. A second
width declared next to the first would leave those consumers on the old value
and slide the sidebar out from under the layout.

So collapsing sets `--sidebar-w` itself, on the shell root, and everything that
already reads it follows for free. That is the whole layout change.

### 4. The label leaves the screen, not the accessibility tree

A rail of unlabelled icons is the failure mode of this pattern, and it is
usually shipped by accident: the label is removed with `display: none`, which
removes it from the accessibility tree too, and every destination becomes an
anonymous glyph.

Collapsed rows keep their text in the DOM and hide it visually — the same
`ui-visually-hidden` treatment the loading indicators already use — and each row
carries an `aria-label`. The requirement states it and a scenario holds it,
because this is the part that a visual review cannot catch.

The plan chip and the usage counts, which are prose rather than destinations,
are withdrawn entirely when collapsed; they return on expand.

### 5. Persisted on the device, like the theme

`ui/theme.ts` already owns exactly this problem — read, write, and default a
preference behind one module so nothing else touches `localStorage`, and
tolerate storage being unavailable rather than throwing. The sidebar flag gets
the same shape, in `shell/sidebarState.ts`, under its own key.

**Device-local, not an account preference.** The same candidate wants a rail on
a 13-inch laptop and a full sidebar on a desktop; syncing the choice would make
one of those wrong. `user-preferences` is for facts about the account, and this
is a fact about the window.

### 6. Two ways in, because a shortcut nobody knows is not an affordance

A control in the top bar and a keyboard shortcut. The control is what makes the
feature discoverable; the shortcut is what makes it worth using twice. The
control also guarantees the state is escapable: if the rail is collapsed, the
way back is on a bar present on every authenticated screen.

### 7. The toggle must not re-render the routed content

The obvious implementation puts the flag in `AppShell`'s state beside
`drawerOpen`. That is where the shell's other state lives, and it is wrong here
for a reason `drawerOpen` never exposed: `drawerOpen` only changes on a narrow
viewport, where the routed content is a list. This flag changes on a wide one,
where the routed content can be the **editor** — a Craft.js document tree, a
paginator, and a resume.

`TemplateEditor` is already `memo`ised, so the tree should not re-render. Should
is not a measurement: the memo only holds if every prop is referentially stable
across the parent's render, and a shell-level state change re-renders the route
that builds those props.

So the flag is held in a small context of its own, consumed by the sidebar and
the toggle and by nothing else, and the width reaches the layout as a CSS custom
property rather than as a React prop. The routed content is then not a subscriber
and does not re-render at all — which is both faster and simpler to reason about
than hoping a memo holds.

_What this costs:_ one more context in the shell, rather than one more `useState`
next to an existing one. Cheap, and it is the difference between a toggle that
costs a style recalculation and one that costs a document re-render.

## Risks / Trade-offs

- **An unlabelled rail.** Decision 4, held by a scenario rather than by review.
- **`--sidebar-w` has consumers outside this component.** Decision 3 turns that
  from a hazard into the mechanism, but it does mean the collapsed value is
  load-bearing for the editor's layout, which is already tight.
- **Two behaviours in one component.** Decision 2. Bounded by the breakpoint
  that already exists rather than a new one.
- **A shell-level state change can reach the editor.** Decision 7. The mitigation
  is structural rather than a memo, and close-out measures it rather than
  assuming it.
- **This change reads as a refusal of the request.** It is not — it is the
  requested feature without the requested library, with the review that
  justifies the split written down so the decision can be re-argued on evidence
  rather than remembered as a preference.

## Migration Plan

None. No stored data, no contract. A candidate who has never toggled it sees the
sidebar they saw yesterday; the persisted flag is absent and absent means
expanded.

## Open Questions

None for this change. The open question it deliberately does not answer —
whether Radix should back the hand-rolled interactive components — is recorded
in decision 1 and belongs to its own change.
