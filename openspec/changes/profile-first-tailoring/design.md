## Context

`POST /runs` has taken `{ resume_text, job_text }` since #6, and everything
downstream assumes the résumé arrived with the request: the meter reserves, the run
is created holding that text, and `analyze` is called with it. The web flow mirrors
that shape exactly — `IntakePanel` produces a résumé and a job, `useRun.start` posts
both.

Replacing "the résumé you gave me" with "everything I know about you" is a small
change to that call and a large change to what the product is. Most of the decisions
below are about the seams where the old assumption is load-bearing.

## Goals / Non-Goals

**Goals:**

- Tailoring starts at the job when a record exists.
- What grounds a run is visible, and choosable when the candidate has a reason.
- A run stays answerable about what it was written from, forever.
- The transition does not break a session that is mid-flow.

**Non-Goals:**

- Editing the record from this flow; re-tailoring past runs; changing the interview
  or the writer's grounding rule; multiple records per candidate.

## Decisions

### 1. The source is a discriminated union on the request, defaulting to the record

`POST /runs` takes `{ job_text, source? }` where `source` is `{ kind: 'profile' }`
or `{ kind: 'text', resume_text }`, and its absence means the record.

_Alternative — keep `resume_text` and make it optional._ Rejected: "absent means use
the profile" is a rule you have to know, and it makes the two cases differ by the
presence of a field rather than by naming which they are. When the one-off path is
taken, that is a real product decision and the request should say so.

**Legacy shape accepted for a deprecation window.** A request carrying a bare
`resume_text` is read as `{ kind: 'text', resume_text }`. This is not tidiness — the
SPA is served from Hosting and a candidate with a tab open across a deploy is
mid-flow with the old bundle. Breaking them to save a branch would be choosing our
convenience over their half-finished application. The branch is removed once the
old bundle can no longer be in use.

### 2. The run snapshots the text it was grounded in, and records the version

The run keeps `resume_text` — now derived server-side from the record — **and**
stores `source: { kind: 'profile', profile_version: n }`.

Both, not either. The version alone answers "which state of the record?" only while
that state is still reconstructible, and nothing in this product stores the record's
history. The snapshot alone answers "what text?" but not "was this before or after I
added my last job?". Together they make a finished run permanently explainable,
which is the property the entire grounding claim rests on.

This also settles a question that would otherwise arrive later as a bug report: the
candidate edits their record, opens a résumé they generated last month, and finds it
unchanged. That is correct, and the run can now say why.

### 3. Grounding text is the record plus its evidence, built by a pure function

`profileToGroundingText(profile)` in `libs/core` serializes the record with
`resumeToText` (moved there in #39) and appends the evidence log — the candidate's
own confirmed answers, verbatim, with the questions they answered.

The evidence belongs in the grounding text because it is exactly the material the
writer is permitted to use: things the candidate confirmed in their own words. Not
including it would mean the product asks a question, stores the answer, and then
withholds it from the only step that could use it.

It is serialized as evidence, plainly labelled, not as résumé prose — so the writer
receives it as what it is, on the same footing as the source document, and the
grounding rule applies to it unchanged.

### 4. A record that is all placeholder cannot ground a run

#40 lets a candidate create a record and abandon it at "a name and some placeholder
guidance". Tailoring from that would produce a résumé grounded in nothing, and the
model would have every incentive to fill the vacuum.

So the flow refuses, in the flow rather than at the API's edge: the job step says the
record has nothing in it yet and links to it. The API refuses too, because a UI check
is not a rule.

### 5. The one-off upload is a source for this run, and an offer afterwards

Grounding this run on a one-off document is straightforward. What to do with the
document afterwards is the real decision, and there are three options: discard it,
add it to the record automatically, or offer.

Automatic is wrong twice — it spends a source-additions allowance the candidate did
not ask to spend, and it modifies the permanent record as a side effect of an
unrelated action. Discarding is wasteful: the candidate went and found this file
precisely because it holds something the record lacks.

So: use it, and at review offer to keep it, routing into #41's normal ingestion with
its normal review and its normal metering. The offer is one line, and declining it
costs nothing.

### 6. The stepper changes shape rather than showing a completed step

With a record, the flow is **Target job → Interview → Review**: three steps, not four
with the first pre-satisfied.

A greyed-out "Upload ✓" would be telling the candidate about a step that does not
exist for them, which is how a simplification gets read as a thing that went wrong.
The no-record case has its own four-step shape, and a candidate sees one or the
other, never a hybrid.

### 7. The statement of what is being used carries a date and a link

"Your global résumé will be tailored to this job — last updated 12 June. View it."

The date is what makes the sentence useful: a candidate who added a job last week
learns that the record is current, and one who has not touched it in a year learns
the opposite at the moment it matters. A bare "using your global résumé" states a
fact nobody can act on.

## Risks / Trade-offs

- **Per-run token cost rises, possibly a lot** → Named in the proposal, and its
  measurement is a task rather than a follow-up. If a populated record proves
  expensive, the fix is a bounded projection for grounding — designed from the
  measurement, in the way #11 was.
- **A candidate's record is worse than the résumé they would have picked** →
  Possible early on, when the record has one source. That is what the one-off upload
  and the offer to fold it in are for, and #43 makes the record improve on its own.
- **Removing the picker removes a familiar control** → It removes two decisions from
  the highest-intent moment in the product. The capability it provided — tailoring
  from a résumé that is not the current record — survives as the one-off path.
- **A tab open across the deploy** → The legacy request shape is accepted for a
  window, so an old bundle's request still succeeds. Removed on a stated schedule,
  not left to rot.
- **The record becomes a single point of failure for every run** → It is also the
  single point of improvement. Its absence and its emptiness are both handled
  explicitly rather than falling through to a bad résumé.

## Migration Plan

**Stored data:** nothing migrates. The run's `source` field is optional; a run
created before this change has none, and every reader treats its absence as "the
text supplied with the request", which is what it was.

**The wire:** `POST /runs` accepts the new shape and the legacy shape simultaneously.
The order is: deploy the API (accepting both), then the web bundle (sending the new
one), then remove the legacy branch in a later change once the old bundle's cache
lifetime has passed.

**Existing users:** a candidate with runs but no record meets the no-record state,
which offers exactly what #40 and #41 built — including folding in the résumés they
already made here, which costs no model call. The transition path is the feature.

**Rollback** is the previous bundle plus the previous API. Runs created with a
`source` field are read by the old code as runs with an extra field, which Zod
ignores.

## Open Questions

- Whether the review step's "keep this résumé" offer should appear before the run
  finishes rather than after. Earlier is more likely to be taken and competes with
  the interview for attention; later is calmer and some candidates will have closed
  the tab. Decide from behavior, not from taste.
- Whether a run should be blocked when the record is merely **thin** rather than
  empty — no experience entries, say. The line between thin and empty is a judgement
  the product should not make on a career-changer's behalf, so for now only empty is
  refused.
