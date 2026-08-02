# profile-first-tailoring

## Why

The record exists (#39), the candidate can build it (#40, #41), and the tailoring
flow still opens by asking for a résumé.

Concretely, `IntakePanel` asks a candidate who has already given this product their
entire career to answer "which résumé?" before they may answer "which job?" — with a
dropzone and a radio group over their three most recent runs. Both controls exist to
solve a problem that no longer exists. The step is pure friction: an extra decision,
on the wrong subject, at the moment of highest intent.

The deeper cost is that the run is grounded on **one document** rather than on
everything known. A candidate whose Kubernetes experience is in the record but not in
the résumé they happened to pick gets asked about Kubernetes as though the system had
never heard of it — and then writes a résumé that omits it, because the writer may
only use what it was given.

`tailor-from-existing-resume` (#20) said this in its own proposal: the résumés worth
reusing are the ones the candidate created here. It built the best available answer
at the time, which was a picker over three of them. This change removes it, because
the reason it existed is now solved properly.

## What Changes

- **The flow starts at the job.** When a career record exists, the tailoring
  workspace opens on **Target job** and nothing else. The stepper loses a step. The
  fastest path from intent to interview becomes: paste the posting, continue.

- **The résumé picker is removed**, both controls: the three-most-recent radio group
  from #20 and the dropzone that preceded it. Neither is hidden, moved, or kept as a
  fallback — the record replaces them.

- **What is being used is stated, not assumed.** The job step says plainly that the
  candidate's global résumé is what will be tailored, with the record's date and a
  link to it. A default that cannot be seen is a default nobody can trust.

- **One-off sources stay possible, by choice.** A control — off by default — reveals
  an uploader: _use a different résumé for this job_. This exists because the
  candidate's reason for it is real: an old CV, out there somewhere, holding evidence
  the record does not yet have. Choosing it grounds **this run** on that document.

- **And then it offers to keep it.** After a run grounded on a one-off upload, the
  review step offers to add that document to the global résumé through #41's
  ingestion — so the next job does not need it either. Offered, never automatic: it
  costs an allowance and it changes the permanent record.

- **When there is no record, the flow says so and offers both ways to make one** —
  upload a résumé, or start from scratch — and continues into the job step once one
  exists. This is the only state in which an upload is asked for rather than offered.

- **A run records what grounded it.** The run stores the source it used and, for the
  record, **which version of it** — plus the résumé text as a snapshot. Editing the
  record afterwards must not retroactively change the answer to "what was this
  written from?", and a stored version with no snapshot would only answer it as long
  as no version was ever deleted.

- **`POST /runs` takes the job, and optionally a source.** `resume_text` stops being
  required. The legacy shape keeps working for a deprecation window so a browser tab
  open across the deploy does not break mid-flow.

## Capabilities

### New Capabilities

None. This change re-grounds an existing flow; it introduces no new product surface.

### Modified Capabilities

- `tailoring-ux`: the intake step becomes conditional and the résumé picker is
  removed.
- `runs-api`: the create-run request takes a job and an optional source; a run
  records what grounded it.
- `tailoring-pipeline`: the grounding text is the career record plus its evidence,
  rather than one document.

## Impact

- **Code**: `apps/web` — `TailorWorkspace.tsx` (conditional steps),
  `IntakePanel.tsx` (picker removed; becomes the no-record and one-off paths),
  a job step with the source statement, the review step's "keep this résumé" offer;
  `apps/api/src/routes/runs.ts`; `libs/core` — the create-run contract, the run's
  source record, and `profileToGroundingText`; `libs/agents` — nothing structural,
  the analysts and writer receive the same `resume_text` argument they always have.
- **API**: `POST /runs` changes shape. `GET /runs/:id` gains the source the run was
  grounded on. No new endpoint.
- **LLM cost**: **this change increases per-run cost, and the increase is not
  bounded by anything in this proposal.** The grounding text grows from one résumé
  (~600–900 tokens) to the whole career record plus its evidence log, which for an
  established candidate may be several times that. It reaches `gap_analyst` and
  `writer`, twice per run. It is stated here rather than discovered later, and the
  verification section requires it to be **measured against a populated record before
  the change is considered done**, in the way `llm-cost-optimization` (#11)
  established after a 7× overrun found the other way. If the measurement is bad, the
  answer is a bounded projection of the record for grounding — designed then, from
  the number, not now from a guess.
- **PII**: no new data class. The same résumé text, the same owner, the same
  collections. Two things narrow: a run no longer requires the candidate to re-upload
  a document to Cloud Storage for every job, so the number of stored copies of a
  résumé **falls**; and the snapshot a run keeps is already how runs work today. The
  profile version stored on the run is an integer.
- **Depends on**: #39 (the record), #40 (a way to have one), #41 (the way most
  people will get one, and the ingestion the review step's offer calls into).

## Non-goals

- **The record is not edited from the tailoring flow.** Tailoring reads it. Editing
  it is #40's screen, reachable by a link. Two editors over one record, one of them
  mid-flow, is how a candidate loses track of what their record says.
- **No re-tailoring of past runs.** A run is what it was; the record moving on does
  not rewrite it. That is the point of the snapshot.
- **No automatic ingestion of the one-off upload.** Offered at review, never applied
  silently — it spends an allowance and changes the permanent record.
- **No change to the interview.** The same batched questions, the same one-at-a-time
  transcript. Not re-asking what the record already answers is #43, deliberately
  separate: it changes what the analysts are told, which is a different risk from
  changing what they are grounded in.
- **No change to the writer's grounding rule.** It may still use only what its source
  states and what the candidate confirmed. What changes is that its source is now the
  whole record.
- **No multi-profile selection.** One record per candidate, as #39 decided.
