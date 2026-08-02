# profile-ingestion

## Why

After #39 and #40 a candidate has a career record they can build by typing. Everyone
who already has a résumé — which is most people, and all of the product's existing
users — has to retype it into a product that has been reading their résumés for
months.

The material is already there. Every finished run holds a `TailoredResume` with a
structured `resume_object`, owner-scoped, in Firestore. Every upload is in Cloud
Storage under `resumes/{owner}/…`. The system has, for an active user, four or five
structured views of the same career and no way to combine them.

Combining them is the whole difficulty, and it is where this product can most easily
break its own rule. Merging "Senior Engineer, Acme, 2021-03 – 2023-06" from one
résumé with the same role described differently in another means deciding they are
the same role and deciding which bullets say the same thing. Handed to a model as a
free-form rewrite, that is an invitation to produce a smoothed-over third version of
a career that neither source states — a fabrication that looks like a tidy-up.

So this change is mostly about making that impossible by construction rather than by
instruction.

## What Changes

- **A source can be added to the career record**: an uploaded document, or a résumé
  the candidate already produced in a finished run. Both land through one path.

- **Structuring is one grounded call, and only for documents.** Turning résumé text
  into a `ResumeObject` is what the writer already does minus a target job. A run
  source needs **no model call at all** — the run already holds the structured
  object — so folding in previous work is free of tokens.

- **Matching is deterministic first, and the model only decides the residue.**
  Entries whose employer, title and dates agree after normalization are matched in
  code. Bullets identical after normalization are deduplicated in code. Only what
  that cannot settle is put to a model. This is #11's lesson applied before the
  fact: the cheapest call is the one not made.

- **The model returns decisions over identifiers, never text.** The merge step emits
  a **plan** — "incoming entry `x` is the same role as existing entry `y`", "incoming
  bullet `b` duplicates existing bullet `c`" — drawn from a closed set of ids that
  were in its input. The plan is applied by a **pure function in `libs/core`**. An id
  that was not in the input fails validation, so the merge cannot introduce a
  sentence that no source contains. **The fabrication surface is not reduced; it is
  absent**, because there is no field in the output through which prose could arrive.

- **Disagreements are surfaced, never resolved silently.** When two sources give a
  role different dates or a different title, that is a **conflict**: the existing
  value stands, the difference is reported, and the candidate decides. A merge that
  quietly picked one would be the system asserting something about a person's history
  on no authority.

- **A merge is proposed, then applied.** `POST /career-profile/sources` produces a
  pending merge held **server-side** and returns a summary of what would change plus
  the conflicts; applying it resolves the conflicts and writes the record. The
  proposal is never round-tripped through the client, for the reason already
  recorded for run state: it holds the full résumé. Pending merges expire.

- **Provenance finally earns its shape.** After a merge, a bullet present in two
  sources carries both, and the sources panel from #40 shows a record built from
  several documents — which is what it was designed against.

- **Metering: a new billable operation, with its own allowance.** Adding a source
  calls a model, so it is metered in the same transaction that starts it — the #8
  gate binds it. It is **not** charged as a tailoring run: a plan advertising "30
  tailored résumés" that silently spends one on an upload would make an advertised
  inclusion false. The catalog gains a per-plan **source-additions** allowance as
  data, alongside the run allowance.

## Capabilities

### New Capabilities

- `profile-ingestion`: turning a document or a previous run into part of the career
  record — structuring, matching, the merge plan, conflicts, and their review.

### Modified Capabilities

- `career-profile`: provenance becomes genuinely multi-source; the record gains the
  pending-merge lifecycle.
- `usage-metering`: a second countable operation beside the tailoring run.
- `billing-plans`: each plan states a source-additions allowance, as data.

## Impact

- **Code**: `libs/core` — merge-plan schemas, the deterministic matcher, and
  `applyMergePlan` (pure); `libs/agents` — a `profile_structurer` node and a
  `profile_merger` node; `apps/api` — `POST /career-profile/sources`, the pending-
  merge store and its routes, meter call sites; `apps/web` — the "add a résumé"
  entry on the Global resume screen and the merge-review surface.
- **API**: `POST /career-profile/sources`, `GET /career-profile/merges/:id`,
  `POST /career-profile/merges/:id/apply`, `DELETE /career-profile/merges/:id`. The
  three routes from #39 are unchanged.
- **LLM cost**: **this change adds spend**, and it is the only one of the five that
  does. Per added source: **zero** model calls for a run source; **one** structuring
  call plus **at most one** merge call for a document, the merge call omitted
  entirely when the deterministic matcher settles everything and omitted trivially
  when the record is empty (the first source has nothing to merge against). Model
  routing reuses the existing tiers — structuring is an extraction task and takes the
  extractor tier, not the writer's. Prompt caching applies as it does elsewhere.
  Every call is behind a reservation taken **before** the spend.
- **PII**: this is where résumé text moves most. The pending merge holds two full
  résumés and is therefore server-side, owner-scoped, and **expiring** — it is the
  only record in this feature with a TTL, because unlike the profile it has no reason
  to outlive the decision it exists for. No résumé text, no entry title, and no
  matching decision enters a span or a log line; the merge nodes report counts only,
  under the same rule `sentry-observability` (#24) set. `pii-retention-deletion`
  (#28) gains the pending-merge collection.
- **Depends on**: #39 (the record), #40 (the surface a merge is reviewed on), and
  #37 for the stable, server-minted entry identifiers the whole plan is addressed by.
  Without #37 the plan would refer to entries by position and would re-target itself
  if either side were reordered between proposing and applying.

## Non-goals

- **No model-written résumé content, anywhere in this change.** The merge plan's
  output vocabulary is identifiers. The structuring call produces a `ResumeObject`
  from one document and is grounded in it exactly as the writer is grounded in its
  source — it may not add a role, a bullet, or a date the document does not contain.
- **No automatic ingestion.** Nothing is folded in without the candidate asking for
  it and reviewing what it would do. Folding a finished run in automatically is #43,
  and it is a different decision because what it folds in is the candidate's own
  confirmed answers rather than a document's claims.
- **No conflict auto-resolution**, not even for the "obvious" cases. A more recent
  document is not more correct; it is more recent.
- **No import from third-party networks.** A different integration, a different
  consent, and a different set of claims about provenance.
- **No deduplication of skills by meaning.** "React" and "React.js" are matched by
  normalization; "frontend" and "React" are not the same skill and the product will
  not decide that they are.
- **No re-tailoring of existing documents.** Adding a source changes the record, not
  any résumé already produced from it.
