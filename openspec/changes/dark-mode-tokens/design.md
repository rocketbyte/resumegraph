## Context

The theme is one attribute on the document root (`data-theme`) and one stylesheet
of tokens with a `:root` block and a `[data-theme='dark']` block. That design is
sound and unchanged. What failed is upstream of it: the reskin stopped going
through tokens.

`design-system` already required "every token used by the surfaces has a dark
value meeting AA contrast". The reskin did not break that sentence — it stepped
around it, by making the surfaces out of things that were not tokens. There were
45 colour literals across seven app stylesheets, and every one that mattered was
a pale value with no dark counterpart.

Inherited constraints:

- `libs/ui-tokens` is CSS only (`scope:design`), consumed by `apps/web` and
  `apps/marketing`. A token added here serves both surfaces.
- Templates take no design tokens. A resume is a document, not chrome.
- The theme is always explicit: `THEME_BOOT_SNIPPET` stamps `data-theme` before
  first paint, so `[data-theme='dark']` is sufficient and no
  `prefers-color-scheme` query is needed in component CSS.

## Goals / Non-Goals

**Goals:**

- Every surface the reskin introduced reads correctly in both themes.
- The colour lives in one place per job, so a theme is a decision, not a sweep.
- The failure mode that shipped is caught by a test rather than by a screenshot.

**Non-Goals:**

- Restyling anything in light mode. Light values are preserved where they were
  already right, and adjusted only where a token merged two near-identical
  literals or where AA demanded it.
- Theming the resume. It is white paper in both themes.
- A dark treatment for the marketing site, which has its own surfaces.

## Decisions

### D1. Tokens named for the job, not for the colour

**Decision.** `--color-accent-surface`, `--color-accent-tint`,
`--color-accent-tile`, `--color-accent-line`, `--color-accent-track`,
`--gradient-accent-soft`, `--color-accent-ink`, `--color-accent-ink-soft`,
`--color-canvas`, `--color-canvas-sunken`, `--color-success-weak`,
`--color-success-ink`, `--color-brand-ink`, `--color-danger-ink`,
`--color-scrollbar`.

**Why.** A token called `--violet-50` tells the next person nothing about what its
dark value should be, so they guess "a darker violet" and the text on it stops
working. A token called `--color-accent-ink` states the job — _readable text on a
tinted surface_ — and the dark value follows from it: light ink on a dark tint,
which is not a darker version of anything.

**Consequence.** Some near-identical literals merged. Three greens
(`0.42 / 0.46 / 0.5` at hue 155) became one `--color-success-ink`, and two green
backgrounds became one `--color-success-weak`. They were one job at three
lightnesses nobody had chosen deliberately.

### D2. A tinted panel steps off its ground in both themes

**Decision.** The dark values are not the light ones dimmed. A tinted panel sits a
step **lighter** than the dark ground, exactly as it sits a step **darker** than
the light ground.

**Why.** What the tint means is "this is a distinct object carrying the accent" —
the plan card, the current nav row, the score panel. Preserving the _hue_ while
inverting the _relationship_ keeps that meaning; preserving the value loses it
entirely, which is the bug.

**Measured.** Ink on the score panel's gradient: 6.76:1 light / 10.46:1 dark.
Secondary ink, used at 11.5px and therefore the least forgiving pairing in the
set: 4.91:1 light / 7.23:1 dark. Success ink on that gradient: 6.44:1 / 9.79:1.

### D3. One token, one job — danger is ink OR fill, never both

**Decision.** `--color-danger` stays the INK (error text, a field's border, a
badge's label). `--color-danger-fill` and `--color-on-danger` are new, and the
destructive button uses them.

**Why.** The two jobs need opposite answers on a dark screen: ink on the page's
ground has to be light, a fill under white text has to be dark. One token could
satisfy only one of them, and it satisfied the ink — so dark mode drew Delete
account as a pale salmon block, the loudest element on the page and the last one
that should be shouting.

**Measured.** White on the dark fill: 6.55:1, against light's 6.46:1. The control
carries the same weight in both themes rather than the same hex.

**Generalisation.** This is D1 again at a different scale. A token named for a
role it does not have — "danger", meaning both "the colour danger is written in"
and "the colour danger is drawn on" — is the thing that cannot survive a second
theme.

### D4. The document's paper is not themed

**Decision.** The preview's page and the editor's sheet stay `#fff` in both
themes.

**Why.** It is paper. A resume is printed, sent, and read by someone who did not
choose the candidate's theme, and the template that renders it takes no tokens by
an architectural rule this change does not touch. A dark resume is also a resume
nobody can print.

### D5. The guard is "a pale token has a dark answer"

**Decision.** A test reads `tokens.css`, resolves each `--color-*` / `--gradient-*`
/ `--panel-*` / `--ring-*` value to its palest colour (following one `var()` hop,
and taking a gradient's lightest stop), and fails when a value paler than 0.6
relative luminance has no `[data-theme='dark']` override. A second assertion
catches the opposite typo: a dark override whose name matches no light token,
which is silent today.

**Why this rule.** It is the exact shape of the failure: a pale surface with no
dark answer is a surface the dark theme will paint light text onto. It needs no
browser, no screenshot and no per-token bookkeeping — a new pale token is caught
the day it is added.

**What it does not do.** It does not measure contrast, and it does not look at
component stylesheets. A component that writes a literal instead of using a token
is a different failure, invisible from here, and saying so is better than
implying the file is now guarded.

**Two exemptions, argued in the file.** `--color-on-accent` and `--color-on-danger`
are white in both themes because they label a saturated fill, which is the same
colour whichever theme is showing.

**And a second guard, added after the first one missed a leak.** A colour token
declared in a component stylesheet's `:root` applies to BOTH themes: that block
has the same specificity as `[data-theme='dark']` in the token library and loads
after it, so it silently wins everywhere. This shipped while the change was being
written — `--color-bg: #f5f5f5` in `side-panel.css`, meant to soften the light
app's ground, gave the dark app a light grey frame around every card. No
stylesheet outside the token library may set a `--color-*` / `--gradient-*` /
`--panel-*` / `--ring-*` / `--shadow-*` custom property. Layout customs in a
component `:root` (`--side-panel-w`) are untouched: they are the same value in
both themes by nature.

**Alternatives considered.**

- **Lint every component stylesheet for colour literals.** Rejected for now: the
  remaining literals are legitimate (paper, `var(--token, #fff)` fallbacks, shadow
  alphas, and two saturated accent gradients that read correctly on either
  ground), so the rule would be mostly an allowlist — and an allowlist is a place
  to add an exception rather than a place to be stopped.
- **Screenshot tests in both themes.** The right tool, a much larger commitment,
  and not this change.

## Risks / Trade-offs

- **Light-mode drift.** Merging near-identical literals moves a handful of light
  values by a fraction of a lightness step. Each merged value was checked against
  AA at its smallest use.
- **The test is a floor, not a ceiling.** It proves every pale token is answered;
  it does not prove the answer is legible. The figures in D2 were computed by hand
  and are recorded here because nothing recomputes them.
- **Surfaces outside this sweep.** The marketing site is not covered. It consumes
  the same token library, so it inherits the new values, but nothing here verifies
  it.
- **Unverified in a browser.** This is colour, and this app does not screenshot-
  test. The dark screen needs looking at.

## Open Questions

- **Does the dark theme's accent still belong to the old palette?** Dark maps
  `--color-accent` to `--indigo-400`, from before the reskin retuned light to the
  canvas's violet. The two themes are each coherent now but are not the same hue
  family. Retuning dark's accent is a design decision, not a bug fix, and it is
  not made here.
