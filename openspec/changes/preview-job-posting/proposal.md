# preview-job-posting

## Why

The preview names the posting and will not show it.

`PreviewHeader` prints `Senior Backend Engineer · Acme · updated 3d ago` and stops there, because
`RunView.job` is a **summary**: title, company, seniority, and a keyword list capped at eight for
display. The posting itself — the text the candidate pasted, and the requirements `job_analyst`
split it into — is stored on the run record as `job_text` and `job_spec` and has never left the
server. `GET /runs/:id` does not send it.

So on the one screen whose whole subject is "here is the résumé we optimized for that job", the job
is a line of provenance. A candidate holding eleven tailored résumés cannot check what any of them
was actually written against without going back to the job board and finding the posting again —
and the posting they applied against may already be gone.

The run also already knows something better than the posting alone: **which requirements it found,
and which of them the résumé now evidences.** `requirementCoverage` computes exactly that to print
"24 / 31" beside the score, and then throws away the per-requirement detail that produced the
number. The candidate is told how many requirements are covered and never which ones.

## What Changes

- **A run's posting becomes readable by its owner.** A new `GET /runs/:id/job` returns the posting
  verbatim plus the requirements `job_analyst` extracted, each carrying whether the tailored résumé
  evidences it. Owner-scoped like every other run read. **Its own endpoint, fetched when the
  posting is opened** — not a widening of `GET /runs/:id`, which every preview and editor load pays
  for and which most visits would never read. A posting is routinely thousands of words.

- **The preview opens the posting from its header**, as an icon-only control beside Export, present
  for any run that has a posting — including one still `awaiting_answers`, where reading the
  posting is most useful and where the header currently offers nothing at all.

- **The posting is addressable.** Its open state lives in the URL (`?job` on the preview's
  address), so the browser's Back closes it, a reload re-opens it, and the view can be linked. A
  modal rather than a page: opening the posting is _reference_ — read it, close it, keep reading
  the résumé — and a page would unmount the document the candidate came to look at and return them
  to the top of it.

- **The posting is rendered as prose, with the tailoring's own findings marked on it.** The
  original text is re-flowed into paragraphs and bullet lists (it arrives hard-wrapped from job
  boards), and every occurrence of a requirement's ATS keywords is marked with **that requirement's
  outcome** — evidenced by the tailored résumé, or still a gap. The candidate reads the real
  posting and sees, in place, what the run did with each part of it.

- **The per-requirement outcome becomes a named domain function**, and `requirementCoverage` is
  re-expressed in terms of it. The count beside the score and the marks on the posting are then the
  same rule by construction, and cannot drift into contradicting each other.

- **Keyword matching is boundary-checked and never counted.** It is a reading aid: a mark that is
  missed loses a highlight, and nothing is derived from how many marks appear. This is the standing
  position — `SavedResume` already refuses to print a keyword count because "Go" matches "Google" —
  and this change respects it rather than quietly reversing it.

- **An icon-only button variant** joins the design system, so a reference action can sit in a
  crowded header without a label. The header's _primary_ action keeps its label.

## Capabilities

### New Capabilities

None. The posting already belongs to `runs-api`, and the preview screen already belongs to
`resume-library`.

### Modified Capabilities

- `runs-api`: a run's stored posting and its per-requirement outcomes are readable by the run's
  owner through an endpoint of their own.
- `resume-library`: the saved-résumé page can open the posting the résumé was tailored against; the
  view is addressable, and marks the posting with the run's own findings.

## Impact

- **Code.** `libs/core`: `RunJobViewSchema` and `RequirementOutcomeSchema` in `runs-contract`,
  `requirementOutcomes` in `match-score` (with `requirementCoverage` re-expressed over it),
  `deriveRequirementOutcomes` in `run-summary`, and a new framework-free `job-posting` module that
  turns posting text plus requirements into rendered blocks and marked spans. `apps/api`: one route
  on `runs.ts`. `apps/web`: `SavedResume`/`PreviewHeader`, a `JobPostingDialog`, `api.ts`, a
  `reading` dialog size and an icon-button variant in `primitives.css`.
- **Ports and adapters.** None added. The posting is already on `RunRecord`; this reads a field
  that is already stored, through the existing `RunStore.get`.
- **Cost.** **Zero LLM spend.** Everything shown is data the run already produced — the stored
  posting, the stored job spec, the stored gap report — and every derivation is a pure function.
  No model is called, nothing is metered, and the endpoint is therefore outside the #8 gate.
- **PII.** The posting is **not the candidate's personal data** — it describes an employer's
  vacancy — which is why `job` has always been safe to project. It is, however, **free text a
  candidate pasted**, and a real posting routinely carries a named recruiter and their email
  address: third-party personal data the candidate did not author. Three consequences, all of them
  constraints rather than new storage. **Retention and deletion are unchanged**: `job_text` is
  already on the run record, already deleted by `RunStore.remove`, and already covered by the
  retention window `pii-retention-deletion` (#28) owns — this change stores nothing new and extends
  no lifetime. **The read is owner-scoped** and must not disclose that a run it does not own
  exists. **Nothing reaches observability**: the endpoint's span carries the run id and the
  outcome, never the posting, never a requirement's text, never a keyword — the standing rule that
  span attributes are bounded scalars and the uid is the only identifier that leaves the runtime.
  The response also carries **no résumé text and no interview answers**: the outcome per
  requirement is an enum derived from whether an answer was non-empty, never from what it said.

## Non-goals

- **A page for the posting.** Rejected above: reference, not navigation. If the posting is later
  wanted _beside_ the résumé while editing, that is a docked panel in the editor and a different
  change — it does not argue for a route now.
- **Editing or re-analyzing the posting.** The dialog is read-only. Re-tailoring against an amended
  posting is a new run, which is metered, and pretending otherwise inside a reference view would
  put a billable action behind a glance.
- **Re-running the audit to refresh the marks.** The outcomes are derived from what the run stored,
  like the score and the coverage count beside them. A run reports what it did, not what it would
  do today.
- **Highlighting the requirement _text_.** Only the analyst's ATS keywords are matched, because
  they are the strings the posting actually contains; a requirement's `text` is the analyst's own
  paraphrase and would almost never appear verbatim.
- **Any count derived from the marks.** See above — the marks are a reading aid, and the honest
  denominator is requirements, which the page already prints.
- **Showing the posting on the library card.** A card is a summary; this is the detail view's job.
- **Stripping the recruiter's contact details out of the posting.** The candidate pasted the text
  and is the only person who can read it back; redacting what they submitted would be guessing at
  their own document.
