# Design: web-stitch-redesign

## Context

The reference is the Stitch project **"Modern AI Resume Builder"** (`projects/6672272750618240466`).
Its screens are Tailwind pages generated against a Material-3-shaped token set. This repo does not
use Tailwind and will not adopt it: `web-design-system` (#14) established a semantic CSS custom
property layer whose stated contract is "rebrand = change values here; nothing else". The redesign
is therefore delivered as a **token retune plus new primitives**, not a styling-engine swap. That
keeps the diff proportional to the visual change and keeps the #14 contract intact.

## Goals / Non-Goals

**Goals**
- Match the Stitch screens closely enough that a side-by-side reads as the same product: palette,
  type scale, spacing rhythm, component shapes, and layout structure.
- Turn the interview into a chat with a persistent, visible question counter.
- Feed every designed panel from data the system already has.

**Non-Goals**
- Adopting Tailwind, a component library, or a webfont-heavy icon font pulled at runtime.
- Any feature that needs a model call (see proposal Non-goals).

## Decisions

### 1. Token retune over styling-engine swap

The Stitch token set maps onto the existing semantic layer with a small number of additions. The
mapping is mechanical:

| Stitch                                          | This repo                              |
| ----------------------------------------------- | -------------------------------------- |
| `primary #4441c4` / `primary-container #5d5cde`  | `--color-accent` / `--color-accent-alt` |
| `surface #f8f9fb` / `surface-container-lowest`   | `--color-bg` / `--color-surface`        |
| `surface-container-low/…-high/…-highest`         | `--color-surface-2/-3/-4`               |
| `outline-variant #c7c4d6` / `outline #777585`    | `--color-border` / `--color-border-strong` |
| `on-surface #191c1e` / `on-surface-variant`      | `--color-text` / `--color-text-muted`   |
| spacing `4/8/16/24/40/64`                        | `--space-1..6` re-based to that scale   |

The additions the design needs and #14 did not define: `--color-accent-alt` (the gradient's second
stop), the four-step surface-container ramp, `--font-display` (Hanken Grotesk), the `label-caps`
type role, and `--gradient-ai` used by the brand, the score ring, and the Upgrade button.

**Alternative rejected:** adopting Tailwind to paste the generated markup verbatim. It would be the
fastest route to pixel fidelity and the worst outcome structurally — two competing styling systems,
the #14 contract dead, and every future rebrand touching every file.

### 2. Fonts are self-hosted, icons are inline SVG

Stitch pulls Inter, Hanken Grotesk, and **Material Symbols** from Google's CDN. A runtime CDN
dependency in the app shell is a third-party request on every page load and a render-blocking
failure mode. Fonts are declared with a system fallback stack so the layout is correct before they
resolve; icons ship as a small inline-SVG set (`Icon.tsx`) covering only the ~16 glyphs the design
actually uses. This also keeps the icon set tree-shakeable rather than a 200KB variable font.

### 3. The interview is a transcript, not a wizard step

**This is the central change.** The current `InterviewPanel` renders `questions[cursor]` and throws
away the answered ones. The chat needs the history, so the component takes the full array plus the
cursor and renders:

```
for i in 0..cursor-1:   coach bubble (question i)  +  candidate bubble (answers[i])
at i == cursor:         coach bubble (question i)  +  composer
```

Answers already live in `useRun`'s `answers` ref, keyed by `requirement_id`. A ref is invisible to
React's render, so the transcript would not repaint when an answer is added. `useRun` therefore
promotes the collected answers to **state** and exposes them as `answeredPairs` — an ordered
`{ question, answer }[]` derived from `questions.slice(0, cursor)`. The submit path still reads a
plain record and still posts **one batch** to `POST /runs/:id/answers`; the wire contract and the
number of requests are unchanged.

**Question numbering** is rendered on every coach bubble as `Question N of M`, where
`N = index + 1` and `M = questions.length` — both already available, both from the static
server-derived array. It is announced to assistive tech via `aria-live="polite"` on the transcript
region so a screen-reader user gets the same position information a sighted user reads off the
badge.

**Why not a scrollback-free single bubble?** Because the value of the chat framing is that the
candidate can see what they already told the coach; without history it is the same form with
rounder corners.

### 4. Designed panels are backed by existing data

| Design element                        | Source (already computed, already paid for)                  |
| ------------------------------------- | ------------------------------------------------------------ |
| Target Job card (title, company, tags) | `JobSpec.title/company/seniority` + `Requirement.keywords`    |
| Live Feedback → confidence bar         | `match_score` from the gap report                             |
| Live Feedback → tips                   | static `GUIDE` / knowledge-base entries in `libs/core`         |
| Review → score ring                    | `match_score`                                                  |
| Review → Key Improvements              | `TailoredResume.changes[]`                                     |
| Review → ungrounded items              | `TailoredResume.still_missing[]`                               |
| Dashboard cards                        | `RunSummary` (role, date, status, score) from `GET /runs`      |

The only server change this requires is #5. Everything else is already on the wire.

**On the confidence bar:** the design labels it "real-time" and implies per-answer scoring. That is
a model call per answer. It is instead labelled as the pre-tailoring match score, which is what the
number actually is — a mislabelled honest number is worse than a plainly labelled one.

### 5. `CreateRunResponse.job` is a projection, not a new computation

`POST /runs` already receives `job_spec` from `pipeline.analyze` and already persists it; the
handler simply did not serialize it. The response gains:

```ts
job: { title, company, seniority, keywords: string[] }   // optional
```

`keywords` is the de-duplicated union of `requirements[].keywords`, capped at 8, computed in a pure
helper in `libs/core` next to `deriveQuestions`'s consumers. It is **optional** so an older client
and a run created before this change both still parse — the UI hides the Target Job card when it is
absent rather than rendering placeholders.

**Alternative rejected:** a second endpoint `GET /runs/:id/job`. An extra round-trip for data the
first response already held in memory.

### 6. Dashboard cards without thumbnails

The design's cards are dominated by a 3:4 document thumbnail. Rendering one means rasterizing a
resume — a render service that does not exist until #21. The card keeps the design's frame, score
badge, title/subtitle, and action row, and fills the thumbnail area with a typographic preview
built from the run's own summary fields. When #21 lands, that block is swapped for the real
rasterization without touching the card's layout.

## Risks / Trade-offs

- **Pixel fidelity vs. hand-written CSS.** Reproducing Tailwind utility output by hand drifts.
  Mitigated by driving every value from the retuned tokens (the same numbers the Stitch config
  declares) rather than eyeballing, so the drift is bounded to layout, not scale.
- **Token retune is global.** Changing `--color-accent` and the spacing scale restyles every
  existing screen at once, including ones with no Stitch reference (auth, preferences, cover
  letters). That is the intent of the #14 contract, but it means those screens must be checked
  for contrast regressions, not assumed correct. The existing primitives test suite plus a
  contrast pass over both themes covers this.
- **Transcript growth.** A long interview produces a long scroll. The transcript region scrolls
  within a fixed-height panel and auto-scrolls to the live question, matching the design's
  `max-h` chat area.

## Migration Plan

Ordinary forward change; no data migration. `CreateRunResponse.job` is additive and optional, so
the API can deploy before or after the web build with no coordination.
