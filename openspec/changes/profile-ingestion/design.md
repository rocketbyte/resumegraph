## Context

Every previous change in this product that involved a model asked it to **write**
something: requirements, questions, a resume, a cover letter. Each is grounded, and
grounding is enforced by the prompt plus a schema that shapes the output.

Merging is different in kind. There is no new information to produce — both sources
already exist and the answer is entirely determined by them. Asking a model to
"merge these two resumes" would be asking it to re-emit text it was given, which is
the single most reliable way to get text it was not given: a bullet from one source
lightly rephrased toward the wording of the other, or two roles smoothed into one.
Nothing in the output schema would catch it, because a rephrased bullet is a valid
string.

So the design question is not "how do we prompt this carefully". It is: how do we
build a merge in which producing new prose is not an available move.

## Goals / Non-Goals

**Goals:**

- Fold a document or a previous run into the career record without the record ever
  gaining a sentence no source contains.
- Spend as few tokens as the task actually requires.
- Surface disagreements between sources rather than deciding them.
- Let the candidate see what a merge would do before it happens.

**Non-Goals:**

- Automatic ingestion, third-party import, semantic skill deduplication,
  conflict auto-resolution, or re-tailoring existing documents.

## Decisions

### 1. The merge model's output vocabulary is identifiers, not text

The merge node's structured output is a **plan**: for each incoming entry, either
"new" or "the same as existing entry _y_"; for each incoming bullet, either "new" or
"a duplicate of existing bullet _c_". Every `y` and `c` is an identifier that was in
the node's input. The plan is validated against the input's identifier set, and an
unknown identifier fails the whole plan.

The plan is then applied by a pure function in `libs/core`, which copies strings
from the two inputs and never composes one.

This is what makes the guarantee structural. The node **has no field through which a
sentence can arrive**, so "the merge cannot invent" stops being a property of a
prompt — which is a hope — and becomes a property of a type, which is a test.

_Alternative — ask for the merged resume and diff it against the sources to catch
invention._ Rejected: a diff cannot distinguish a rephrasing from a normalization,
so it either rejects legitimate merges or admits invented ones, and the threshold
between those is exactly the judgement we were trying not to delegate.

### 2. Deterministic matching first; the model gets only the residue

Two entries are matched **in code** when employer and title agree after
normalization (case, punctuation, common suffixes) and their date ranges are the
same. Two bullets are deduplicated **in code** when they are identical after
normalization.

Only what survives that goes to the model, and if nothing survives, **no model call
is made at all**.

Two reasons. The first is cost: `llm-cost-optimization` (#11) is the change in this
repo authored from a measured 7× overrun, and its lesson is that the cheapest call
is the one not made. Most re-uploads of one's own resume differ in wording, not in
which jobs they list; the deterministic pass will settle most of them.

The second is that a deterministic matcher is **reviewable**. When it matches two
entries, the reason is a rule someone can read. That is worth more than a marginally
higher match rate on the cases it declines.

### 3. A conflict is reported, never resolved

When two sources agree that an entry is the same role but disagree on a field —
different end date, different title, different employer spelling — the merge does
not choose. The existing value stands, the difference is recorded as a conflict, and
the candidate resolves it when reviewing.

The tempting heuristics are all wrong. "Prefer the more recent source" assumes
recency implies accuracy; a resume written last week can contain a typo that a
resume from 2022 does not. "Prefer the longer value" prefers verbosity. "Prefer the
existing record" is what the system does **provisionally**, and the difference
between that and deciding is that the candidate is told.

This is the same principle as the interview: when the system does not know, it asks
rather than assumes.

### 4. A merge is proposed and held server-side, then applied

`POST /career-profile/sources` runs the pipeline and stores a **pending merge**:
both resumes, the plan, and the conflicts. It returns a summary — counts of what is
new, what is matched, what conflicts — and the conflicts themselves, which the
candidate must see to resolve.

Applying it (`POST /career-profile/merges/:id/apply`) carries the resolutions and
the profile's `base_version`, and writes the record through #39's existing rules.

_Alternative — return the whole proposal to the client and have it `PUT` the result._
Rejected on the principle already recorded for run state in the project context:
state between two calls is a server-side row, never round-tripped through the
client, **because it holds the full resume**. A merge proposal holds two.

Pending merges expire. Unlike the profile, a proposal has no reason to outlive the
decision it exists for, so it is the one record in this feature with a TTL.

### 5. Structuring is an extraction, and takes the extraction tier

Turning resume text into a `ResumeObject` is the same task `resume-extractor`
already performs on upload, one level further up: not "what does this PDF say" but
"what shape does what it says have". It is not a writing task, and routing it to the
writer tier would be paying writer prices for extraction.

It reuses the routing config `runs-api` (#6) owns. It is grounded exactly as the
writer is: only what the document states, nothing added, nothing inferred, missing
fields left missing — the same reasoning that made `contact.email` optional in #11,
because a required field with no honest source is a fabrication trap.

### 6. A run source costs nothing

A finished run already holds a `TailoredResume` with a structured `resume_object`.
Folding it in needs no structuring call, and if the deterministic matcher settles
it, no call at all.

This matters more than it sounds: it means an existing user's first act — folding in
the resumes they already made here — is free, so the record starts populated without
anyone paying for the privilege of the product using data it already had.

### 7. Metering is a second operation, not a second use of the run counter

Adding a source is metered in the transaction that starts it, per the #8 gate.

It is deliberately **not** charged against the tailoring-run allowance. `payments-
checkout` (#25) established that plan inclusions state only real capabilities, and
`web-account-settings` (#21) put the allowances on the plan card as data. A plan
that says "30 tailored resumes" and spends one of them on an upload has made its own
advertisement false — which is the specific failure both of those changes were
written to avoid.

So the catalog gains a `source_additions` allowance per plan, as data, and the meter
gains a second counter. The free plan's allowance is set so that onboarding — one
document plus a couple of previous runs — completes inside it, because a candidate
who cannot build a record cannot evaluate the product.

## Risks / Trade-offs

- **The deterministic matcher declines a match the model would have made** → It
  falls through to the model, which is the design. The matcher's job is to be cheap
  and right, not exhaustive.
- **The model matches two entries that are not the same role** → The candidate sees
  the matched pairs in review and can reject one. A wrong match is visible; it merges
  two roles whose employers differ, which is obvious on the review screen.
- **Review is one more step between "add my resume" and a finished record** → Real,
  and accepted. The step exists because the alternative is a career record silently
  edited by a model. The summary is designed so a clean merge with no conflicts is
  one glance and one button.
- **Structuring a badly extracted PDF produces a poor record** → It produces a record
  the candidate reviews and edits in #40's editor, with provenance pointing at the
  document. A bad extraction is visible as bad text, not as a plausible invention.
- **Two allowances is more billing surface to explain** → It is also the only version
  that keeps the existing plan card true. The card already renders inclusions from
  data, so it gains a line rather than a redesign.
- **A pending merge holds two full resumes** → Server-side, owner-scoped, expiring,
  and never in a span. It is the shortest-lived PII in the product by design.

## Migration Plan

None on existing data. The career record's schema is unchanged: provenance already
supports several sources per field — this is the change that finally produces some.

Pending merges are a new collection with a TTL from the start rather than one
retrofitted, which is the practice the project context requires.

Rollback is the previous bundle. A pending merge left behind expires on its own; a
record already merged is a valid record with no dependency on this change's code.

## Open Questions

- Whether a source that turns out to add nothing — every entry matched, every bullet
  duplicate — should still be recorded as a source. It is honest provenance ("two
  documents support this") and it clutters the panel. Leaning toward recording it,
  and deciding when the panel has real data in it.
- What the right free-plan allowance is. It should cover onboarding, which is a
  question about real users' resume counts, and the number is data — so it can be
  set from measurement after launch without a deploy.
- Whether the structuring call should also run on the **original uploaded document**
  for runs whose upload is still in Cloud Storage, rather than on the tailored
  output. The original is closer to the truth; the tailored version is the one the
  candidate reviewed and accepted. Probably the original, and it needs the storage
  keys to still resolve, which retention (#28) will decide.
