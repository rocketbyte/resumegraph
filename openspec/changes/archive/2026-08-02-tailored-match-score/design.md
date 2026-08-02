## Context

A run holds four things by the time the writer finishes, all already persisted:

| Data                    | Shape                                                    |
| ----------------------- | -------------------------------------------------------- |
| `job_spec.requirements` | `{ id, text, priority: must_have \| nice_to_have, ... }` |
| `gap_report.matches`    | one per requirement: `{ requirement_id, evidence }`      |
| `answers`               | `{ requirement_id, question, answer }`                   |
| `result.still_missing`  | `string[]` — free text from the writer                   |

`gap_report.match_score` is the model's judgement of the **original** resume. Nothing in the system
has ever produced a number about the tailored one.

Two constraints shape everything below. First, **cost**: this product measures its changes in LLM
calls, and a per-run recurring cost for a display number is the kind of spend `llm-cost-optimization`
exists to prevent. Second, **honesty**: the product's whole premise is that it does not assert what
it cannot ground, which applies to claims about its own output as much as to resume bullets.

## Goals / Non-Goals

**Goals**

- A post-tailoring score that moves when the tailoring actually closed gaps.
- The movement visible — before and after together, not one number replaced by another.
- Every existing run scored, without a migration.
- Not one additional token of LLM spend.

**Non-Goals**

- An independent re-audit of the written resume (see Decision 1).
- Changing, re-deriving, or hiding the before score.
- Score history, re-scoring on demand, or per-requirement score breakdowns in the UI.

## Decisions

### 1. Derive the score; do not re-run `gap_analyst`

The obvious implementation is to feed the tailored resume back through the existing `gap_analyst`
node and take its new `match_score`. That is genuinely more accurate: it reads what was actually
written instead of inferring it, and it is the only version that can detect a writer that ignored an
answer without saying so.

It was rejected on cost. A run makes exactly three LLM calls, which is the property that makes it
priceable; a fourth — Sonnet, over the full tailored resume plus the requirements — adds roughly a
third to the analyst spend of **every completed run, forever**, to produce a number the candidate
glances at once. `llm-cost-optimization` was authored because a run cost 7× its estimate; adding a
recurring call for a display value is the same mistake with better intentions.

_What this costs, stated plainly:_ the derived score infers that an answered requirement the writer
did not flag as `still_missing` was actually worked into the resume. That inference is what the
re-audit would have verified. Decision 3 bounds how wrong it can be, and Decision 5 makes the UI
copy claim only what the number supports.

_Also rejected:_ asking the writer to emit its own score. It costs nothing and is worth nothing —
the author grading its own homework, in a product whose central claim is that it refuses to assert
the ungrounded.

### 2. Derive on read; store nothing

The score is computed in the projection that already builds `RunView` and `RunSummary`, not written
to the run record.

_Why:_ it is a function of data the record already holds, so storing it would be a second source of
the same fact — the exact drift `PLAN_LIMITS` and `toRunSummary` are shaped to avoid. Two
consequences fall out for free: **every historical run is scored** the moment this ships, with no
backfill job and no migration, and a future correction to the formula applies to all runs at once
instead of leaving stale numbers in Firestore that nothing will ever revisit.

_Cost:_ the derivation runs on every read of a run. It is arithmetic over arrays that are already
in memory — bounded by the requirement count, which is tens.

### 3. The formula: earned share of the headroom

```
weak        = matches where evidence is 'partial' or 'none'
closed      = weak AND the candidate gave a non-empty answer
                   AND the writer did not report it still missing
weight(r)   = 2 if r.priority == 'must_have' else 1

after = before + (100 - before) x (Σ weight(closed) / Σ weight(weak))
```

Four properties, each deliberate:

- **It never decreases.** `after >= before` always. This is not flattery — the writer only adds
  content it can ground and never removes what the original proved, so a tailored resume cannot match
  the posting _less_ well. A score that could drop would be reporting noise in the derivation as
  regression in the resume.
- **It is bounded by what the original left open.** The gain is a share of `100 - before`, so a
  resume that started at 90 can gain at most 10. Closing every gap yields exactly 100; closing none
  yields exactly `before`.
- **It is anchored to the model's own number.** The before score is a model judgement and the delta
  is arithmetic. Deriving _both_ ends from the formula would have produced a cleaner theory and a
  worse product: the before score would no longer be what `gap_analyst` said, and the two numbers a
  user compares must come from a common origin or the comparison is meaningless.
- **Must-haves count double.** A requirement that gets a resume rejected when absent is not worth the
  same as a nice-to-have, and `priority` is already in the job spec. The 2:1 ratio is a judgement, not
  a measurement — it is one constant in one place, adjustable without touching any surface.

_Edge cases:_ no weak requirements (`Σ weight(weak) == 0`) → `after = before`, no division; no
answers → `after = before`; the result is rounded to an integer and clamped to `[before, 100]`.

### 4. Identifying what the writer left ungrounded

`still_missing` is `string[]` of free text — the writer is told to put requirements it could not
ground there, not to emit ids. So a requirement counts as still-missing when its `id` **or** its
requirement `text` appears (case-insensitively) in any `still_missing` entry.

_Why not something stricter:_ the alternative is changing the writer's output schema to emit ids,
which is a prompt change, a model-output change, and a re-tuning risk on the most expensive call in
the run — for a display number. Not worth it.

_Why the failure mode is acceptable:_ a missed match means a requirement the writer flagged is
counted as closed, so the score is slightly high. It cannot go the other way — the substring test
never invents a `still_missing` entry — and it cannot exceed the headroom cap. A future change that
does make the writer emit ids can tighten this with no change to any surface.

### 5. The UI shows movement, and says what the number means

The review panel shows both numbers and the delta between them ("55% → 78%"), not one score. The
existing caption "Measured against the posting before tailoring" moves to the before number, where it
is true, and the after number gets its own honest caption.

_Why both:_ a single replaced number invites "78% of what?" and hides the only thing the candidate
actually wants to know — whether the interview was worth the effort. The delta _is_ the product's
value proposition, rendered.

_Where the before score still stands alone:_ the interview panel. During the interview there is no
after score yet, and that panel's copy ("your answers below are what close the gap") is already
about the before number.

### 6. Additive on the wire, in both directions

`RunViewSchema` and `RunSummarySchema` each gain one `.optional()` number. The writer stream gains a
new SSE event carrying it, emitted after the existing `result` event.

_Why an event rather than folding it into the `result` payload:_ the `result` frame is a serialized
`TailoredResume`, which is the writer's **model-output schema**. Putting a server-computed number
inside it would mean either polluting that schema — so the model is asked for a field it must not
produce — or sending a shape that no longer matches its own type. A separate event keeps the writer's
contract clean, and `parseSse` already ignores event names it does not know, so an older client
reads the stream exactly as it does today.

_Why not have the client refetch `GET /runs/:id` after the stream:_ it would work, and it costs a
round trip plus a visible gap where the panel shows the wrong number before correcting itself.

## Risks / Trade-offs

- **The score reads as more authoritative than it is** → it is bounded (never above 100, never below
  the original, never more than the headroom), it is presented as movement rather than as a verdict,
  and its caption does not claim a re-audit.
- **A writer that silently drops an answer inflates the score** → the honest limit of Decision 1,
  bounded by the headroom cap and by counting only requirements that were weak _and_ answered. If it
  proves to matter in practice, the re-audit is still available and this change does not foreclose it.
- **Substring matching against `still_missing` misses a flagged requirement** → fails toward slightly
  generous, never toward punishing a candidate; tightenable later behind an unchanged interface.
- **The 2:1 must-have weight is a judgement** → one named constant in `libs/core`, covered by a test
  that asserts must-haves move the score more than nice-to-haves rather than asserting a magic number.
- **Two scores confuse where only one is shown** (a list card) → the list shows one number and labels
  which it is: the after score once the run is `done`, the before score while it is not.

## Migration Plan

No migration. The score is derived on read (Decision 2), so historical runs are scored the moment
this deploys.

1. `libs/core` — the pure function and its tests; contract fields.
2. `apps/api` — projection + the new SSE event.
3. `apps/web` — the stream reader, then the three display surfaces.

Deploy is ordinary. API and web are independent: an API ahead of the web app emits a field and an
event the SPA ignores; a web app ahead of the API finds the field absent and renders exactly today's
behavior, because every new field is optional and the UI already handles a null score.

**Rollback:** revert. Nothing was written, so there is no state to unwind.

## Open Questions

None blocking.

- **Whether the before score should also become derived**, making both ends one method. It would make
  the two numbers theoretically consistent at the cost of discarding the model's judgement, which is
  the more informative half. Not now, and Decision 3 records why.
- **Whether `still_missing` should carry requirement ids.** It would make Decision 4 exact. It is a
  writer prompt and schema change, so it belongs to a change that is already touching the writer.
