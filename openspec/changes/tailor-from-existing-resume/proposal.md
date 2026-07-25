# Proposal: tailor-from-existing-resume

## Why

A candidate applying to their fourth job re-supplies the same document a fourth time. Everything
needed to avoid that already exists: `GET /runs` lists their finished tailored resumes, and
`GET /runs/:id` returns the tailored result to its owner — the same data the review step renders
and the copy affordance serializes. The intake step simply never offered it.

The paste box in that panel is the other half. It is a second way to supply a resume that yields a
worse input than either alternative — unstructured text the candidate had to assemble by hand —
and it doubles the intake surface for no capability. It goes.

## What Changes

- **MODIFIED** `tailoring-ux` (owner #10, previously modified by #13, #17, #19): the Upload step
  drops the paste-text fallback and gains an **or select existing** list of the candidate's
  **three most recent finished** tailored resumes. Selecting one starts the new tailoring from
  that resume's text instead of an upload. Upload and selection are mutually exclusive.

## Impact

- **Owner:** owns no capability. Modifies one, named above. **No server change at all** — no new
  endpoint, no new collection, no new port, no new adapter, no schema field. The panel reads
  `GET /runs` (added by #17) and `GET /runs/:id` (added by #6), both already owner-scoped, and
  serializes the result with the existing `resumeToText` helper the review step's copy affordance
  uses.
- **Cost:** **zero change to LLM spend.** No new prompt, node, call site, or model-output field.
  A reused resume produces exactly one run, metered by `POST /runs` exactly as an uploaded one is.
  Listing and opening a saved run are Firestore reads the app already performs elsewhere.
- **PII:** no widening. Both endpoints already return this data to this owner — the run list is
  summary-only, and the full run is fetched only for the resume the owner explicitly selected, at
  the moment they select it. Nothing new is stored, nothing is persisted in the browser, and
  retention (#21) is untouched: the change adds no data that could outlive a run.

## Non-goals

- No reuse of the **original uploaded file**. The stored blobs at `resumes/{uid}/…` carry no
  filename and no index; listing them would need a new collection, a new port method, and a
  backfill — for a worse result than reusing the tailored output the candidate actually reviewed.
- No paging, search, or "see all". Three is what the step needs.
- No resume management (rename, delete, preview) — deletion is `pii-retention-deletion` (#21).
- No change to run creation, metering, the pipeline, or the interview.
