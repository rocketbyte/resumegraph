## Context

Tailoring today is `TailorWorkspace` (`apps/web/src/features/tailor/`): an in-shell, three-stage
workspace (Prepare → Interview → Review) over the `useRun` state machine
(`intake → analyzing → interview → writing → review | error`). Guests reach the same component at
`/try/tailor` through `GuestApp`, outside the shell. The run's data the client sees:

- **Before analysis:** the résumé source — extracted text from `POST /intake/resume`, the career
  record the intake loaded, or a résumé typed in — and the posting.
- **After `POST /runs`:** `match_score`, `job` (title, company, seniority, keywords) and the
  `questions` (one per requirement the résumé did not fully prove, with `role_options` for
  attribution). Requirements the résumé _does_ prove are not sent.
- **During `POST /runs/:id/answers`:** an SSE stream of `delta` frames — the writer's native
  structured output, i.e. the `TailoredResume` JSON as it is generated — then `result` and `score`.

There is no animation library in `apps/web`. The design system is Tailwind v4 + shadcn/Base UI with
the product's tokens; Avo (the buddy) already animates long waits with CSS.

## Goals / Non-Goals

**Goals:**

- One full-screen tailoring wizard for guests and accounts, driven by the existing `useRun`.
- The waits become the demonstration, using only the run's real data.
- Smooth, interruptible motion that costs nothing when the wizard is not open and nothing to
  readers who prefer reduced motion.

**Non-Goals:** pipeline or prompt changes; new guest rules; editing in the wizard; the marketing
site; the follow-up interview dialog on a finished résumé (see proposal).

## Decisions

### 1. Motion (motion.dev) for animation

`motion` (the successor of Framer Motion) gives exactly the primitives this needs without custom
machinery: `AnimatePresence` for step enter/exit with direction, **layout animations** and
`layoutId` for requirement chips travelling from the posting to the experience they match, spring
physics, `useReducedMotion`, and `LazyMotion` + `domAnimation` to keep its cost to the features
used (≈15 kB gzip in the lazy wizard chunk). It animates transforms and opacity on the compositor.

_Alternatives:_ CSS transitions/`@starting-style` — fine for fades, but no exit animation for
unmounting steps and no shared-element movement; React Spring — capable, but a heavier mental
model and less idiomatic for layout/exit; GSAP — imperative, larger, licence nuances; AutoAnimate —
too limited (no shared elements, no direction). Motion is the de-facto React choice and the
smallest that does all of it.

### 2. `partial-json` for the streamed résumé, and assembly from the result

The Anthropic adapter does **not** stream the writer's JSON today: it emits one progress ping
("Generating…") and returns the structured result whole, because a partial document cannot be
validated. The wizard therefore handles both shapes of stream with one renderer:

- **When the stream carries the résumé** (a future streaming adapter), `partial-json` (≈1 kB, no
  dependencies) reads the largest valid object from the accumulated text, once per animation frame,
  with strings not allowed to be partial — a field appears only once its closing quote has arrived.
- **When it does not** (today), the Building step holds its writing state until the result arrives,
  then reveals the result's parts in reading order (`firstParts`, about 90 ms apart), holds the
  finished page for a beat, and moves on. Every word shown is the writer's output; only the pacing
  is the wizard's. Reduced motion shows it whole at once.

Making the adapter stream the structured output (forwarding the provider's JSON text deltas, then
validating the completed document as today) is a separate change to the one adapter, verified
against the live model with approval; this change does not depend on it.

_Alternatives:_ hand-written incremental parser — reinventing a solved problem; a timed "fake
progress" before the result — shows text the writer has not produced, which the product never does.

### 3. The wizard is a presentation over `useRun`, not a second state machine

`useRun` keeps owning requests, phases, answers and retry. The wizard derives its step from
(`phase`, the local pre-run step `résumé | job`, and whether the candidate pressed _Continue_ on the
analysis): `intake` → Résumé/Job; `analyzing` → Analysis (waiting); `interview` → Analysis (results,
until Continue) then Coaching; `writing` → Building; `review` → Template. `useRun` gains only
what the wizard must read and does not have: the `requirements` list from the create-run response
and an `onDelta` subscription for the raw stream (today it folds deltas into `progress`). Tests of
`useRun` stay valid.

### 4. Full screen outside the shell, entered with a slide

`/resumes/new` (and `/resumes/:id/interview` when resuming a run) render the wizard **before** the
shell's layout, the way `/upgrade` and `/checkout` already do in `AppShell`; `GuestApp` mounts it
for `/try/tailor`. The wizard frame is a fixed full-viewport surface that enters with a spring from
the right (`x: 100% → 0`) over a dimmed snapshot of the screen it was opened from, and leaves to the
right. Steps inside move horizontally by direction (forward from the right, Back from the left).
Leaving returns with `navigate(-1)` when there is history inside the app, else to the app's home
(or, for a guest, the landing page).

### 5. Scenes

- **Résumé:** the intake's existing sources, restyled as three large choices (career record,
  upload with `react-dropzone` as today, type it in), one selected.
- **Job:** a single large textarea with the application caption when present.
- **Analysis:** left, the candidate's résumé laid out line by line from the source text (lines fade
  and rise in a staggered cascade, capped so a long résumé still finishes in about a second); right,
  an indeterminate scanning state with Avo working. When the response arrives, the posting's
  requirements drop in as chips (must-have first) and travel (`layoutId`) into three lanes — _met_,
  _partial_, _missing_ — while the match score counts up to the report's value. _Continue_ appears.
- **Coaching:** the existing interview card logic (question N of M, role attribution chips, back),
  restyled; the answered transcript collapses above as compact pills.
- **Building:** a paper sheet in the default template's typography; parsed parts mount with a
  fade-and-rise as they become readable; a soft caret marks the part being written.
- **Template:** `TemplateDocument` from `@resumekit/react` renders the result at preview scale; a
  horizontal rail of the catalog's templates (the list `TemplateRail` already reads) switches it,
  with a cross-fade; the audit sits beside it (`MatchScoreCard`, changes, still missing). The choice
  is saved with the existing `putPresentation`. Then _Open my résumé_.

### 6. Performance and accessibility

Only `transform`/`opacity` animate; lists animate as a whole with staggered children rather than
per-item layout passes where possible; the résumé line cascade and streamed parts use
`will-change` only while animating. `MotionConfig reducedMotion="user"` makes every transition
instant for readers who ask. Each step's heading receives focus on entry (`tabIndex={-1}`) and a
polite live region names the step. Controls are interactive from their first frame — no
`pointer-events: none` during entrances.

### 7. The API projection

`libs/core` adds `RequirementViewSchema` `{ id, text, priority, evidence }` and
`requirementsOf(spec, gap)`, a pure function beside `summarizeJob`; `POST /runs` includes it.
It never includes `resume_proof`. Optional in the schema so older clients and the resumed-run view
stay valid; the wizard degrades to the questions-only view when it is absent (a resumed run).

## Risks / Trade-offs

- [The stream is not guaranteed to be the résumé's JSON in schema order] → render by key, not by
  position, and fall back to the indeterminate building state if no readable part appears; the
  final `result` is always authoritative.
- [Re-parsing a growing string on every frame] → parse at most once per animation frame on the
  accumulated text; the résumé JSON is small (tens of kB), so this is well under a millisecond.
- [A long analysis makes the line cascade finish early] → the cascade is the first second only;
  after it, the scanning state and Avo carry the wait, indeterminate and honest.
- [Motion adds a dependency] → lazy-loaded with the wizard route; nothing else imports it.
- [Removing `TailorWorkspace` drops tests] → its behaviour scenarios move to wizard tests at the
  same level (intake gating, one batch of answers, review offers); construction-level tests go.
- [This branch inherits the unpublished `@resumekit/static|export` dependency] → CI cannot install
  until resumekit 0.2 is published; independent of this change, but it blocks merging it too.

## Migration Plan

Ship behind no flag: the routes stay the same, so the switch is the deploy. Rollback is the release
rollback (`rollback.yml`). The API field is additive and optional, so a rolled-back web app ignores
it and a rolled-back API simply omits it (the wizard shows the questions-only analysis).

## Open Questions

- None blocking. The exact template shown first is the run's current presentation, else the
  catalog default.
