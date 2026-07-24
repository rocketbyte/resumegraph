# Proposal: web-resume-workspace

## Why

The tailoring flow works but looks like a prototype: two flat panels, no sense of progress, a
review step that shows structure but doesn't feel like a *finished, ATS-ready resume*, and — most
importantly — **nothing is kept**. Every run is thrown away, so a user can't come back to a resume
they made. This change turns the flow into the product's core workspace inside the new shell (#16):
a guided upload → tailor → transform → **ATS-ready** experience, and a **Resumes** library of the
tailored resumes they've created.

## What Changes

- **MODIFY** `tailoring-ux`: re-home the flow inside the app shell as a **staged, guided
  workspace** — a beautiful **dropzone** upload (drag/drop + browse) plus job paste, a visible
  **stepper** (Upload → Interview → Review), the one-at-a-time interview on cards, and a review
  step that presents the tailored resume as a **polished, ATS-ready document** with the change
  audit and `still_missing`, plus a **Transform/download** affordance. Authentication chrome moves
  to the shell (#16), so the flow no longer renders its own header/auth control.
- **ADD** `resume-library`: the **Resumes** section — a list of the user's saved tailored resumes
  (most recent first) with match score and target role, opening any one back into its review, and
  a clear entry to start a new tailoring. Empty state guides first-time users to their first run.
- **MODIFY** `runs-api`: add an **owner-scoped list** so the library has data — a `GET /runs`
  endpoint returning the caller's runs (summary fields only) and a `RunStore.listByOwner` method.
  Listing returns summaries, never another user's runs, and never leaks resume text in the list.

## Impact

- **Owner:** `resume-library` (new). Modifies `tailoring-ux` (owned by `web-tailoring-flow`, #10)
  and `runs-api` (owned by `runs-api`, #6) — this change is the single modifier for the list
  endpoint and `RunStore.listByOwner` (the port method is added in `libs/core`, the Firestore
  adapter in `apps/api`).
- **Cost:** none directly. It drives the existing metered `POST /runs` / answers endpoints; all
  LLM spend stays behind the #8 metering gate. The list endpoint performs no LLM calls.
- **PII:** the resume library surfaces personal data (past tailored resumes). The **list** returns
  only summary fields (id, created_at, target role, match score, status) — **not** resume text or
  answers — so a listing never broadens PII exposure. Full resume text is fetched only for a
  specific run the owner opens. Retention and hard-delete of these saved runs are owned by
  `pii-retention-deletion` (#19); this change adds no new retention path, only makes existing
  owner-scoped runs listable.

## Non-goals

- No new template gallery or PDF/LaTeX export engine — that is #20/#21. "Transform/download" here
  means presenting the ATS-ready structured resume and a plain text/markdown copy affordance;
  templated PDF export arrives with the export changes.
- No cover letters (#18). No account-deletion execution (#19). No changes to the interview/writer
  pipeline or its cost profile.
