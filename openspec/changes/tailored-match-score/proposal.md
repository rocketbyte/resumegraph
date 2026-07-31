## Why

The match score a candidate sees after tailoring is the score of the resume they **uploaded**.

`gap_analyst` scores the original resume against the posting — `GapReportSchema` says so in its
own field description, "How well the resume matches the posting BEFORE tailoring" — and that one
number is then the only score the product ever has. It is written once into `gap_report.match_score`
and read forever: by the interview panel, by the review panel after the writer finishes, by every
card in the Resumes list, and by the saved-resume page. The review panel is even captioned
"Measured against the posting before tailoring," which is honest and also an admission: the product
completes its central job and then shows the user a number that predates the work.

So the one moment the score matters most — "did the tailoring actually help?" — is the moment it
answers a different question. A candidate who closed six gaps in the interview sees the same 55%
they saw before they typed anything.

## What Changes

- **The domain gains a post-tailoring score**, derived — not asked of a model. A pure function in
  `libs/core` computes it from what a finished run already holds: which requirements were weak, which
  of those the candidate answered, and which the writer reported as `still_missing`.
- **The score is derived on read, never stored.** It is a projection of the run record, exactly as
  `toRunSummary` already projects `match_score`. That means **every existing run gets its
  post-tailoring score with no migration and no backfill**, and a change to the derivation cannot
  leave stale numbers behind in Firestore.
- **`GET /runs/:id` and `GET /runs` carry it** as a new optional field, present only once a run is
  `done`. **The live writer stream carries it too**, as a new SSE event, so the review panel shows it
  the moment tailoring finishes rather than after a refetch.
- **The review panel shows the movement, not just a number**: the before score, the after score, and
  the gap closed between them. The Resumes list and the saved-resume page show the after score for a
  finished run and the before score for one still in flight, each labelled for which it is.
- **Nothing breaks.** Every added field is optional and every added event is additive: an older
  client ignores what it does not know and renders exactly as it does today. No request shape, no
  stored document shape, no model-output schema, and no prompt changes.

## Non-goals

- **No second audit of the tailored resume.** Re-running `gap_analyst` on the writer's output would
  be more independent and would cost an extra Sonnet call on every completed run — roughly a third
  more analyst spend, forever, for a number. The derivation is chosen over the re-audit deliberately;
  see `design.md` for what that trades away.
- **No change to how the before score is produced.** `gap_analyst` still scores the original resume
  and still owns `match_score`. This change adds a second, clearly distinct number beside it.
- **No new model output.** The writer is not asked to grade its own work.
- **No re-scoring on demand, and no score history.** One before, one after, both derived.

## Capabilities

### New Capabilities

None. Scoring belongs to the domain model that already defines `match_score`, and the surfaces that
show it already have owners.

### Modified Capabilities

- `domain-model`: the domain SHALL define a post-tailoring match score derived from a completed
  run, alongside the existing before-tailoring score in the gap report.
- `runs-api`: the run view, the run list, and the writer stream SHALL carry the post-tailoring
  score for a completed run, as additive optional data.
- `tailoring-ux`: the review step SHALL present the post-tailoring score and the movement from the
  original, rather than presenting the pre-tailoring score as the run's score.
- `resume-library`: a listed resume SHALL show the post-tailoring score once its run is finished,
  distinguishable from the pre-tailoring score shown while it is not.

## Impact

**Code**

- `libs/core/src/lib/match-score.ts` (new) — `scoreAfterTailoring(...)`, framework-free and pure;
  `run-summary.ts` extends the projection; `runs-contract.ts` adds two optional response fields.
- `apps/api/src/routes/runs.ts` — the `GET /runs/:id` projection computes it, and the answers
  stream emits one additional SSE event after the result.
- `apps/web` — `hooks/useRun.ts` reads the new event; `features/tailor/TailorWorkspace.tsx` review
  panel shows before → after; `components/DocumentCard.tsx` and `routes/SavedResume.tsx` prefer the
  after score for a finished run.

**Contracts and data**

- `RunViewSchema` and `RunSummarySchema` each gain one **optional** number. Existing clients parse
  unchanged.
- One **new** SSE event on `POST /runs/:id/answers`. The existing `delta`, `result`, and `error`
  events are untouched, and an unknown event name is already ignored by the stream reader.
- **No Firestore change**: no new field, no document shape change, no index, no migration. The
  `RunRecord` is not touched.
- `GapReportSchema`, `TailoredResumeSchema`, `JobSpecSchema` — unchanged. No prompt is edited.

**Cost**

- **Zero LLM spend change.** No prompt, node, model call, or model-output field is added or
  altered. The new score is arithmetic over data the run already paid for — the same discipline that
  makes template switching free.

**PII**

- None added. The derivation reads requirement ids, an evidence enum, whether an answer was
  non-empty, and the writer's `still_missing` list; it never reads resume text or answer content, and
  it emits a single integer. The run list stays summary-only: one more number, still no text.

**Risk**

- The derived score can be **too generous** where the writer silently failed to use an answer it did
  not also report as `still_missing`. The design bounds this — the score is capped by the headroom
  the original left, never decreases, and a requirement the writer flags is never counted as closed —
  and states plainly what the number does and does not claim.
