# answer-attribution — design

## Context

The placement decision is made in `libs/agents/src/lib/nodes/writer.ts` and consumed in
`apps/api/src/routes/profile-sources.ts`, which hands `run.result.resume_object` to
`matchDeterministically` as the incoming resume. Nothing between those two points knows
which employer an answered experience belongs to, because nothing ever asked.

## Goals / Non-Goals

**Goals:**

- The candidate states where an answered experience happened, once, from a closed list.
- A bullet derived from an answer cannot be _persisted_ under a role they did not name.
- The attribution survives the record being reordered and degrades safely when it cannot.
- Zero additional model calls.

**Non-Goals:**

- No new LangGraph node and no change to the merge. The merge is already correct **given** a
  correctly-placed bullet; this change is what makes that antecedent true.
- No durable entry ids. That is #37's, and duplicating it would break single ownership.
- No retroactive attribution of evidence captured before this existed. Absent stays absent.

## Decisions

### 1. Attribution is captured, never inferred

An LLM could be asked which job an answer belongs to. It is rejected for four reasons, in
descending order of importance: the answer frequently does not contain the information, so
the model would be guessing from priors about the candidate's career; a wrong guess writes a
false fact into the record with no TTL and provenance attesting it; it costs a call per
answer; and it re-opens the invention hole `merge.ts` was built to close. The candidate is
already present, and one click is cheaper than all four.

### 2. A role is addressed by a natural key, not a position and not a new id

`merge.ts`'s refs (`experience.0`) are explicitly "scoped to a single merge" and must not be
stored — prepending a job re-points every stored ref, which happens on every job change.

`roleKey` is `normalizeEmployer(company) | normalizeTitle(title) | start | end`, reusing the
_same_ normalizers `sameRole` matches on. That identity is not an accident: a key resolves
exactly when the merge would call two entries the same role, so attribution and merging
cannot disagree about what one job is. Dates stay raw because `sameRole` distinguishes two
stints at one employer by them.

Editing a role orphans its attributions. That is the intended failure: `reconcileAttribution`
degrades an unresolvable key to `role_not_in_record`, which surfaces as unplaced evidence the
candidate can re-place. Recoverable and visible beats stale and invisible.

### 3. The writer declares placements in a side-channel of identifiers

`bullets` stays `string[]`. Making it an array of objects would ripple through every
template, the paginator, the editor and the serializer to record something none of them
render. `answer_placements` is `{ entry_index, requirement_ids }[]` — the entry index
addresses the writer's own output, so it needs no shared vocabulary, and requirement ids are
a closed set from its input, so the field cannot carry prose.

**What this guarantees, precisely.** `merge.ts` gets a stronger guarantee than is available
here, and the difference is worth stating rather than blurring: merging produces no prose, so
its output vocabulary can be closed and invention is unrepresentable. Writing produces prose
by definition. No schema makes a misplaced bullet impossible to _utter_. What this makes
impossible is persisting one silently: a declared misplacement is rejected, and nothing
undeclared is ever attributed in the record at all. The residual failure — a writer that uses
an answer and declares nothing — is covered by the prompt, and its blast radius is a bullet
with no provenance rather than a bullet with false provenance.

### 4. The check is lenient about titles and strict about employers

If the writer reformats a title it was told not to touch, the entry's key stops matching and
every citation on it would be reported as a misplacement — a repair storm at writer prices,
which is the exact shape of the 7x overrun #11 was authored from. So when an output entry
matches no grounding role exactly, the check falls back to comparing employers. The wrong
company is the misstatement that matters; the wrong one of two titles at one employer is
caught by the review step and the merge's conflict flow.

### 5. Role options come from the career record, not from the resume text

At interview time the run holds `resume_text`, a blob. The career profile is the only
structured resume that exists before the writer runs. Structuring the upload instead would
cost a model call that #41 meters as its **own** allowance — spending it inside `POST /runs`
would charge a tailoring run for an ingestion, which is the accounting #41 explicitly refuses.

So a candidate with no record is offered no roles and the control is not shown. Their answers
stay unplaced: free to strengthen the summary and the skills, never to become a bullet under
an employer nobody named. That is a correct state, and it makes building the record the thing
that unlocks placement — which is the direction Phase 6 exists to push.

### 6. Nothing is pre-selected

A deterministic pre-selection (the requirement's keyword appears in exactly one entry) was
considered and dropped. A default that the candidate tabs past is an inference stored as a
confirmation, and this is the one interview field whose mistakes outlive the run. The submit
button stays disabled until they choose — the only place in the flow where that is true, and
it is where it should be.

## Risks / Trade-offs

- [One more click per question, in a flow #44 is shortening] → Accepted, and bounded: the
  control appears only when there are roles to name, and #44's shortening removes whole
  questions, which dominates.
- [A wrong attribution is now a _confirmed_ wrong attribution] → It is visible in the
  transcript, re-read at review, and individually deletable on the record. A guess was none
  of those things.
- [Role keys are PII] → They stay server-side and in the owner's client. `describeViolations`
  and every span attribute carry identifiers and counts only, asserted by test.

## Migration Plan

Additive and backward compatible in both directions. `Answer.attribution` and
`Question.role_options` are optional/defaulted on the wire, so a tab open across the deploy
finishes its interview; the client defaults a missing `role_options` rather than assuming it.
Runs and evidence written before this change have no attribution and read as unplaced.
Rollback is reverting the bundle: the extra fields are ignored by the previous code.
