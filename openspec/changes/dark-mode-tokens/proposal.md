## Why

**Dark mode is broken on the reskinned surfaces, and it broke silently.**

The redesign (#48, #52, #53 and the untracked reskin around them) built its cards
out of hand-picked light `oklch()` values written straight into component
stylesheets — the plan card's gradient, the current nav row's tint, the identity
row at the foot of the rail, the score panel, the improvements list, the tiles
beside the score. Every one of those values is a LIGHT value, and dark mode never
saw any of them: it overrides tokens, and these were not tokens.

So on a dark screen the app paints the dark theme's **light** text onto those
**light** cards. The result is not "slightly off" — it is unreadable: the score
panel's title, the movement figure, every line of the improvements list, and the
signed-in name all disappear at once, on a screen the candidate deliberately
chose to make dark.

Nothing caught it. Types cannot see CSS, lint cannot see a missing override, and
this app does not screenshot-test. The theme has an owner (`design-system`) and a
rule ("token-only, no colour literals") that nothing enforced.

## What Changes

- The reskin's surfaces become **tokens** with a value in each theme: the ground a
  document rests on, the violet-tinted panel family (surface / tint / tile /
  hairline / track / gradient), the readable ink on a tinted surface, the success
  pairing, the brand ink, the danger ink, the scrollbar, and the panel ring.
- Every component stylesheet that hard-coded one of those literals reads the token
  instead — the shell, the resume preview, the editor, the career record, the
  score card, the base stylesheet.
- The dark values are chosen for the **job** each token does, not as a dimmed copy
  of the light one: a tinted panel is a step off the ground it rests on in both
  themes, and the direction of the step is what flips.
- **A token that was doing two jobs is split.** `--color-danger` is the ink that
  error text is written in, which on a dark screen must be light — so the
  destructive button drew itself as a pale salmon block. The fill is its own
  token now.
- **Two tests make the failure visible.** A token whose light value is pale and
  that dark mode does not answer is exactly this bug, and it is checkable from the
  stylesheet alone. So is the leak that followed: a colour set in a component's
  `:root` applies to both themes, and no stylesheet outside the token library may
  set one.

Deliberately unchanged: the resume's own paper is white in both themes. It is a
document, and a dark-mode resume is a resume nobody can print.

## Capabilities

### Modified Capabilities

- `design-system`: the theme contract gains a stated obligation — a surface or ink
  introduced for one theme SHALL be defined for both — and the accessible-contrast
  requirement is stated as binding in dark as well as light.

## Impact

**Code**

- `libs/ui-tokens/src/tokens.css` — the new tokens, in both blocks.
- `apps/web/src/shell/shell.css`, `routes/saved-resume.css`,
  `features/template/designer.css`, `features/tailor/tailor.css`,
  `features/profile/profile.css`, `styles.css` — literals replaced by tokens.
- `apps/web/src/ui/primitives.css`, `features/template/controls.css` — the
  destructive fill reads the fill token rather than the ink one.
- `apps/web/src/theme-tokens.spec.ts` — **new**; the pale-token guard and the
  token-ownership guard.

**Contracts and data**

- **None.** No schema, endpoint, stored shape or payload moves.

**Cost**

- **Zero LLM spend.**

**PII**

- **None.** This change touches colour only. No resume text, no answers, nothing
  reaching a log or a span.
