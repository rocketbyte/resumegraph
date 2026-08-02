## Context

The product has always had exactly one long-lived idea of a person — the account
(`user-profile`, #7: uid, email, optional name) — and everything it knows about
their _career_ lives on runs. A run is a transaction: one posting, one document,
one interview, one output. That is the right shape for a transaction and the wrong
shape for a career.

This change introduces the second long-lived record. Almost every decision below is
about keeping it honest, because a record that accumulates claims is the one place
in this system where the "never invent experience" constraint could quietly fail —
not by a model writing a lie, but by the record losing track of where a fact came
from.

## Goals / Non-Goals

**Goals:**

- One owner-scoped record of a candidate's career, renderable and editable by the
  machinery that already exists.
- Every fact traceable to the source that supports it.
- Confirmed answers preserved as evidence, in the candidate's own words.
- Safe concurrent writes from more than one surface.
- Deletable by its owner, independent of their account.

**Non-Goals:**

- Building a profile from a document (that needs a model — #41).
- Any user interface (#40).
- Any change to how a run is grounded (#42).
- Multiple profiles per owner; sharing; import from third-party networks.

## Decisions

### 1. The record's resume field is a `ResumeObject`

The obvious alternative is a `CareerRecord` shape of its own — a superset with no
`summary`, unbounded arrays, per-entry source lists. It was rejected.

`ResumeObjectSchema` has **no length constraints**. Length is a knowledge-base rule
about a document being sent to an employer, enforced by the `GUIDE` the writer is
given — not a property of the type. A 40-role, 200-bullet `ResumeObject` is valid
today. So the superset is already expressible.

What that buys is not tidiness, it is the entire delivery surface for free: the
profile renders through both templates, edits through the editor from #29–#37,
paginates through the paginator, and serializes through `resumeToText`. A second
shape would need a second renderer, a second editor mode, and a projection between
them that could drift — and the product's central claim is that "a template is a
renderer over `ResumeObject`". Introducing a career record that templates cannot
render would be the first counterexample to it.

The `summary` field is the one awkward fit: a tailored summary proves a target
title, and the profile has no target. It is kept, and holds the candidate's own
standing professional summary. Each run writes its own targeted summary; neither
overwrites the other.

_Cost accepted:_ the profile is not a valid **ATS document** — it is far too long —
and nothing in the type says so. That is handled by never offering export from it
(#40's non-goal) rather than by splitting the type.

### 2. Provenance is a side list keyed by field path, not a field on every entry

Putting `sources: string[]` inside `ExperienceSchema` would change the shape the
**writer's structured output** is validated against, which would mean either the
model producing provenance (a fabrication surface, and tokens) or a schema that
differs between the two places it is used.

So provenance is a separate list of `{ path, source_ids }` beside the resume —
structurally identical to the presentation overlay from #29 and validated against
the same path vocabulary. Both are "annotations on a `ResumeObject` addressed by
path", so they are the same shape and the same reasoning applies to both.

A **list** rather than a map, for the reason `edits` and `formats` are lists: the
Firestore adapter writes through `set(…, { merge: true })`, which deep-merges maps,
so a provenance entry the owner cleared would survive its own clearing.

This is also why the change is ordered after `document-composition` (#37): #37
makes paths **identity-addressed**. Provenance on positional paths would re-target
itself the moment a role was reordered — silently reattributing one job's evidence
to another, which is precisely the failure mode this record exists to prevent.

### 3. Evidence is stored verbatim, and is not resume text

An answer the candidate typed — "I ran the migration to Kubernetes across four
services over about six months" — is the most valuable thing the product collects
and the most dangerous thing to reshape. Turning it into a bullet requires writing
prose, and prose written from prose is where invention enters.

So evidence is stored **exactly as typed**, with the question it answered and the
run that collected it, and it is never a résumé field. It is grounding material:
another input the analysts and the writer may read, on the same footing as the
source resume. Promoting evidence into the record's bullets is a separate decision
with a separate risk, and it belongs to #43 where a human confirms it.

### 4. Optimistic concurrency, not last-write-wins

`PUT /career-profile` carries the `version` the caller read; a mismatch is `409`.

Last-write-wins is the existing rule for `PUT /runs/:id/presentation`, and it is
fine there: one owner, one editor screen, and the loss is a few formatting choices
on a document that can be re-made. Here the losable thing is the accumulated record
of a career, and there will be **at least three writers** — the editor (#40),
ingestion (#41), and the learning loop (#43). Two of those are asynchronous.

A version check is a field and a comparison. Discovering later that an ingestion
silently overwrote an hour of hand-editing is not recoverable.

### 5. `version` is monotonic and runs will record it

Every write increments `version`. Nothing in this change reads it except the
concurrency check — but #42 stores it on the run it grounded, so "what was this
resume written from?" stays answerable after the profile has moved on.

Without it, editing the profile would retroactively change the answer to that
question for every past run. The grounding record is the product's core claim; a
record that can be silently rewritten is not a record.

### 6. `resumeToText` moves rather than being reimplemented

It is a pure function over `ResumeObject` sitting in `apps/web/src/features/tailor/`
because that is where its first caller was. The server needs the same function to
ground a run on the profile (#42), and the review screen's "Copy as text" and #20's
reuse path need it to keep producing exactly what they produce today.

A server-side copy would be a second definition of "what this résumé says", drifting
from the one the candidate sees on the Copy button. It moves to `libs/core`, where
it depends on nothing and both sides import it. Its existing tests move with it.

### 7. The API is three routes and no listing

`GET`, `PUT`, `DELETE` on `/career-profile`, resolved from the caller's uid. There
is no id in the path and no list endpoint — one profile per owner means an id would
be a second way to say `uid`, and a listing would be a way to ask for someone
else's.

`GET` on a candidate with no profile is **404, not an empty profile**. The
difference is the entire first-run experience: #40 must know whether to show the
record or to offer to create one, and an empty record that renders as a blank résumé
would look like data loss.

## Risks / Trade-offs

- **The record becomes stale and nobody notices** → Provenance carries `added_at`
  per source and the record carries `updated_at`; #40 surfaces both, and #43 keeps
  it current automatically. Not solved here, but not designed away either.
- **A `ResumeObject` large enough to be a career record is slow to render** →
  Pagination is already measured rather than estimated, and #34 gates it on the
  flow's height. A 6-page profile is 6 sheets; the editor was built for this.
- **Unbounded retention is a real privacy cost** → It is stated in the proposal,
  surfaced to the owner in #40, and given a self-service hard delete that does not
  require account deletion. The alternative — expiring the record — destroys the
  product's value silently, which is worse and less honest.
- **Two "profile" concepts in one codebase** → Named apart at every level:
  `UserProfile`/`ProfileStore`/`profiles` for the account, `CareerProfile`/
  `CareerProfileStore`/`career_profiles` for the career. No abbreviation of either
  in code.
- **Provenance can go stale when the owner edits a field by hand** → An edited
  field's provenance gains a `manual` source rather than keeping a claim that an
  upload supports text the upload does not contain. Handled by the write path, not
  by hoping.

## Migration Plan

None on stored data: no existing collection, document or field changes. The record
is new, and its absence is a valid state that every reader must handle (`404`).

The only moving part is `resumeToText`, which relocates within the workspace. It is
a pure function with existing tests; the tests move with it and the two call sites
change their import. Nothing about its output changes, which the moved tests assert.

Rollback is the previous bundle. A `career_profiles` document left behind by a
rolled-back deploy is read by nothing.

## Open Questions

- Whether `PUT` should accept a partial patch as well as a full replacement. Full
  replacement is what #40 needs (it edits a whole document) and what makes the
  version check meaningful. #41 may want a narrower write; it can decide then,
  because adding a patch route later breaks nothing.
- Whether provenance should record a **quote** from the source as well as its id.
  It would make "why does it say this?" answerable without opening the original,
  and it duplicates resume text into a second place — a PII trade that should be
  made when #40 shows there is a real question to answer, not before.
