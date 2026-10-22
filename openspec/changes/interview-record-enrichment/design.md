# interview-record-enrichment — design

## Context

`answer-attribution` (#42) already captures the role an answer belongs to, feeds it to the
writer, and rejects a declared placement the candidate did not authorise. What it does not
do is carry the result anywhere but the run.

`profile-ingestion` (#41) can fold a resume into the record, but only as a whole document,
through a merge proposal the candidate reviews.

This change adds the third thing: the single bullet that came from a single answer, going
to the single role that answer named.

## Goals / Non-Goals

**Goals:**

- Tailoring grounds on the record by default; upload stays available.
- An affirmative, attributed answer enriches the record automatically, exactly once.
- Zero additional model calls in the common path.
- An upload's other experience is offered, never taken.

**Non-Goals:**

- No graph node, no tool. See below.
- No second merge engine. An offered upload goes through #41 unchanged.
- No editing of the record here. That is the Global resume screen's job.

## Decisions

### 1. The bullet is harvested, not regenerated

The writer has already written the sentence, in the candidate's voice, from their answer.
Asking a second model call to write it again would cost tokens to produce a _different_
sentence — so the tailored resume and the record would disagree about what the candidate
said they did. Harvesting keeps them identical, which is also what makes "added to the
resume created **and** the global resume" literally true rather than approximately.

`AnswerPlacement` gains `bullet_index`. It is a side-channel the writer already fills in,
so this is one integer on an existing field: `bullets` stays `string[]`, and no template,
paginator, editor or serializer changes. That was the whole reason the side-channel exists.

### 2. Automatic here, offered there — and the line is consent, not convenience

Two flows write to a record with no TTL, and they are treated differently on purpose:

- **An answered experience is automatic.** The candidate was asked a direct question, typed
  a direct answer, and named the job. There is nothing further to consent to, and putting a
  confirmation in front of it would be asking them to agree to something they just said.
- **An uploaded document is offered.** Handing over a CV is one act; endorsing every line
  in it as a permanent claim is another. It also arrives as bulk prose nobody has read in
  this context, with dates and titles that may contradict the record — which is exactly
  what #41's conflict review exists for.

### 3. Never duplicating: rules first, model only for the residue

The same shape as `matchDeterministically`, for the same reason.

1. **Normalized equality** (`normalizeBullet`) against the bullets **at the attributed
   role only**. Most re-tailorings of the same fact settle here, at zero cost.
2. Anything left is offered to `profile_merger`, whose existing output vocabulary already
   answers "does incoming bullet _b_ duplicate existing bullet _c_" over identifiers and
   cannot emit prose. One call for the whole run, or none.
3. The comparison set is one role's bullets, not the record. A prompt proportional to one
   job instead of a career.

**Known limit, stated rather than hidden:** the writer rewords a bullet differently for
each posting, so normalized equality will not catch every restatement, and step 2 is a
judgement that can be wrong in both directions. The record is therefore expected to
accumulate _some_ near-duplicates over many runs. This change bounds it (per-role scope,
idempotent re-application) rather than claiming to solve it; a semantic de-duplication pass
over the record is its own change, with its own review step.

### 4. Idempotency is keyed by the run, which the record already records

`ProfileSource.ref` holds the `run_id`. Applying the same run again replaces that source's
contribution instead of appending, so "add at review, edit, add again" cannot manufacture
duplicates. Without this the offer would be a duplicate factory the first time anyone used
it twice.

### 5. Grounding on the record is the cache-friendly shape, with one honest cost

`llm-cost-optimization` (#11) put the resume first behind a cache breakpoint because one
candidate tailors ONE resume to MANY postings. Grounding on the record makes that
_more_ true — it is the same bytes for every posting, where uploaded files differ.

The cost: merging into the record after a run mutates it, so the next run's cached prefix
misses. That is accepted. Runs are minutes to days apart and the provider's cache TTL is
minutes, so the prefix would usually be cold regardless; the win is within a session of
several postings, which is the pattern that matters.

Grounding on the record also skips extraction entirely — the record is already a
`ResumeObject`.

### 6. Roles are offered from the grounding source, and `role_not_in_record` covers the gap

Role options come from whatever the run is grounded in. On an upload, the record may not
hold the role an answer belongs to; the candidate picks `role_not_in_record`, which #42
already defines. Those bullets are **not** placed automatically — there is no role to place
them at — and become placeable once the candidate accepts the upload's merge, which is the
same review that introduces those roles.

No structuring call is made at run creation to enumerate an upload's roles. That would
charge every upload run for something only some candidates need.

### 7. No node, no tool

The `StateGraph` models the fixed tailoring sequence and holds `job_analyst → gap_analyst`;
even the writer sits outside it so it can stream across the interview seam. This work runs
after a run finishes, against a different aggregate, on a different trigger — a graph node
would make the graph span two aggregates and a human approval, which is what the batched
interview was designed to avoid.

A tool would be worse. Nothing here is the model's to decide: whether to promote is a
deterministic filter, where it goes is the candidate's attribution, whether it is kept is
the candidate's review. A tool would hand a model write access to the record while the
safety story everywhere else is that its output vocabulary is closed and applied by pure
functions.

`profile_structurer` and `profile_merger` set the precedent: plain factories, called from
the route, traced as `nodeSpan` units. "Node" in this codebase means a traced unit of LLM
work, not a `StateGraph` node.

### 8. Layering, so each piece has one reason to change

- **`libs/core`** — pure and framework-free: harvest the answer-derived bullets from a
  tailored resume plus its placements, and apply them to a record at a role. No I/O, no
  LLM. Property-tested the way `merge.ts` is: every string in the result appears in an
  input.
- **`libs/agents`** — unchanged except the writer's declaration. No new call site.
- **`apps/api`** — composition, persistence, metering, and the decision of _when_.
- **`apps/web`** — presentation, and the offer for the upload path.

The enrichment is a pure function of `(record, tailored, placements, attributions)`, which
is what makes it testable without a model, a network or a clock.

## Risks / Trade-offs

- [The writer misdeclares `bullet_index`] → validated against the entry's actual bullets
  and rejected into the existing repair budget, like every other placement claim.
- [Automatic writes to a no-TTL record] → confined to bullets the candidate authored the
  substance of and placed themselves; stated at review; individually removable on the
  record's own screen.
- [Near-duplicate accumulation] → bounded, not solved. See decision 3.
- [Record mutation invalidates the prompt cache] → accepted. See decision 5.

## Migration Plan

Additive. `AnswerPlacement.bullet_index` is optional on read, so runs written before this
parse unchanged and simply yield nothing to harvest. `POST /runs` keeps accepting a
`resume_text` upload, so a client that predates the record-first default still works.
Rollback is reverting the bundle; nothing written is shaped differently.
