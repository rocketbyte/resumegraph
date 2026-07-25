# Proposal: resume-source-library

## Why

Every tailoring run starts by re-supplying the same document. `POST /intake/resume` already
stores the original upload at `resumes/{owner}/{uuid}` and returns a `resume_ref` — and then
**nothing ever reads that ref again**. The bytes are kept, paid for, and unreachable: there is no
record of what the file was, no way to list it, and no way to start a second run from it. A
returning candidate applying to their fourth job re-uploads the same CV a fourth time.

The tailored-resume library (`resume-library`, #17) does not help here. It lists **outputs** —
and by deliberate design (`RunSummary`, `RunView`) it carries no resume text, so a saved run can
never be the input to a new one.

The paste box in the same panel is the other half of the problem. It is a second, divergent way to
supply a resume that produces no file, no stored original, and nothing reusable — the one input
path that cannot be saved. It exists as a fallback for a dropzone that has proven reliable, and it
doubles the intake surface for no capability. This change removes it from the UI (the API's paste
variant stays, so the contract and its tests are unaffected).

## What Changes

- **ADDED** `resume-source-library`: an owner-scoped, recency-ordered record of the source resumes
  a user has provided. Each entry names the document (filename, content type, date) and points at
  the already-stored original. A new tailoring can be started from an entry instead of a fresh
  upload.
- **MODIFIED** `resume-intake` (owner #9): intake **records** each accepted resume as a source
  entry and returns its `resume_id` alongside the existing `resume_ref`/`resume_text`; intake also
  **accepts** `{ resume_id }` as a third request variant, resolving it to the stored original for
  that owner. The paste and upload variants are otherwise unchanged.
- **MODIFIED** `tailoring-ux` (owner #10, previously modified by #13, #17, #19): the Upload step
  drops the paste-text fallback and gains an **or select existing** list of the candidate's **three
  most recent** source resumes, one of which can be chosen in place of an upload.

## Impact

- **Owner:** owns `resume-source-library`. Modifies `resume-intake` (#9) and `tailoring-ux` (#10).
  Introduces one port — `SourceResumeStore` (`libs/core`, `domain-ports`) — with a single Firestore
  adapter owned by this change, and one new endpoint, `GET /resumes/sources`. The
  `ResumeFileStore` → Cloud Storage adapter stays owned by `resume-ingestion` (#9); this change
  only reads through it.
- **Cost:** **zero change to LLM spend.** No new prompt, node, call site, or model-output field.
  Reusing a saved resume re-reads the stored bytes and re-extracts text with `unpdf` locally —
  the same code path uploads already take, which never calls a model. Metering is untouched: quota
  is still reserved by `POST /runs`, and a reused resume produces exactly one run, exactly as an
  uploaded one does. Listing is a Firestore read.
- **PII:** the new `resume_sources` collection holds **metadata only** — owner, storage ref,
  filename, content type, created-at. Resume text and bytes are **not** duplicated into it; the
  original stays the single copy in Cloud Storage, inside the boundary `resume-ingestion` (#9)
  already established. Filenames are personal data (they routinely carry the candidate's name), so
  the collection is owner-scoped on every read, denied by default in `firestore.rules`, and never
  listed cross-user. **Retention/delete impact:** deleting an account must now also delete the
  user's `resume_sources` documents together with the `resumes/{owner}/…` blobs they point at —
  added to `pii-retention-deletion` (#21) in the same edit as this proposal. No new retention
  behavior ships here; this change adds no data that outlives the blobs it references.
- **Sequencing:** inserted at **#20**, before retention, so retention is authored against the
  collection rather than retrofitted. `pii-retention-deletion`, `template-gallery-export`, and
  `latex-render-service` shift to #21/#22/#23 in the ROADMAP in the same edit.

## Non-goals

- No resume **manager** — no rename, no delete-from-list, no preview of a stored resume. Deleting
  is retention's surface (#21); this change only lists and selects.
- No paging, search, or "see all". The list is the three most recent, which is what the intake
  step needs; the cap is enforced server-side.
- No re-parsing improvements, no diffing between versions, no "which resume performed best"
  analytics.
- No change to the API's paste variant. It is removed from the **UI** only, so any non-web client
  and the existing intake tests keep working.
- No client-side caching of resume text. A selected entry is resolved server-side each time, so
  resume text never sits in browser storage.
