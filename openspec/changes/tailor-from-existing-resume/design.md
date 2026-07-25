# Design: tailor-from-existing-resume

## Context

The workspace (#17) already lists the candidate's tailored resumes in the Documents section and
opens any one of them for review, and #19 kept that contract intact. The review step serializes a
`TailoredResume` to ATS-paste-safe text with `resumeToText` for its copy affordance. This change
connects those two facts to the Upload step: what you can read back, you can tailor again.

An earlier draft of this change built a server-side library of the **original uploads** — a
`resume_sources` collection, a `SourceResumeStore` port, a list endpoint, and a `{ resume_id }`
intake variant. It was implemented, then removed: the resumes candidates want to reuse are the
ones they created, and those were already reachable. The abandoned approach is recorded under
Alternatives.

## Goals / Non-Goals

**Goals**

- Start a new tailoring from a resume the candidate already produced, in two clicks.
- Add no endpoint, no collection, and no stored data.
- Remove the paste box.

**Non-Goals**

- Reusing raw uploaded files, managing the list, paging, or searching it.
- Any change to run creation, metering, the pipeline, or the interview.

## How it works

```
IntakePanel
  mount    → GET /runs                  (owner-scoped summaries, already used by Documents)
             filter status === 'done' → take 3
  select   → radio chip, labelled by target_role
  Continue → GET /runs/:id              (owner-scoped, already used by the review screen)
             resumeToText(result)  →  POST /intake/resume { resume_text }
```

Three decisions worth naming:

- **Only `done` runs are offered.** A run that is awaiting answers or failed has no
  `result` — offering it would produce a chip that cannot start anything.
- **The text is the tailored output, not the original.** It is what the candidate reviewed and
  approved, so tailoring it again starts from their best version rather than their oldest. The
  same `resumeToText` helper the copy button uses guarantees the input is exactly what they saw.
- **The run detail is fetched on submit, not on selection.** Selecting is a cheap, reversible UI
  act; fetching only when the run is actually about to start avoids pulling a full tailored resume
  (PII) for a chip the candidate merely clicked through.

Labels come from `target_role`, falling back to a created date, so a chip always names something
the candidate recognizes.

## Intake panel

```
Your resume
┌─────────────────────────┐
│      ⬆  Upload …        │   Dropzone (unchanged)
└─────────────────────────┘
────  OR SELECT EXISTING  ────
( ✓ Senior Product Designer )   ← chips, most recent first, max 3
(   Staff SRE              )
(   Platform Engineer      )
```

- The chips are a **single-select radio group**, not buttons: exactly one resume feeds a run, and
  the selected one is announced as selected rather than shown by color alone. Native radios give
  one tab stop and arrow-key movement for free.
- Selecting a chip clears a chosen file and vice versa — leaving both lit would make the submit
  ambiguous.
- Continue stays gated on "a resume **and** a job description", with "a resume" now meaning a file
  **or** a selection.
- The list is absent entirely when there are no finished runs, or when it fails to load. A picker
  that cannot load is a missing convenience, not a reason to block intake.
- If the selected run turns out to have no result, the panel says so inline and does not start a
  run — better than an empty tailoring.

## Alternatives considered

- **A library of the original uploads** (built, then removed). Intake stored every original at
  `resumes/{uid}/{uuid}` and discarded the reference, so making them listable meant a new
  `resume_sources` collection, a port, an adapter, an endpoint, an index, and a migration for
  everything uploaded before it — all to offer a document strictly worse than the tailored version
  already on hand, labelled by date because filenames were never kept.
- **Widening `RunSummary` to carry resume text** so the list alone could seed a run. Rejected: the
  summary is deliberately PII-free (#17), and a list is exactly where personal data should not be.
- **Client-side recents in `localStorage`.** Rejected: puts resume text on the device, outside the
  server-side PII boundary and outside any delete path.

## Risks

- **A stale list**: runs finished in another tab do not appear until the panel is remounted. The
  list is a convenience with a full upload path beside it, so a refresh is an acceptable remedy.
