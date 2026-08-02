# career-profile-core

## Why

The system re-learns the candidate's career from scratch on every job. A run begins
by being handed a document, analyzes it against one posting, asks about what that
posting exposed, and writes a resume — and then all of it is filed under that run
and never consulted again. Nothing accumulates. The tenth run is no better informed
than the first.

Every one of these is visible in the code today:

- **The interview re-asks what it already knows.** `deriveQuestions(gap_report,
job_spec)` is derived from one `gap_report`, and a `gap_report` is scored against
  one `resume_text`. The answers the candidate typed on their last three runs are
  stored on those runs (`RunRecord.answers`) and are read by nothing except the
  writer that consumed them. A candidate who explained their Kubernetes experience
  in their own words on Monday explains it again on Tuesday.
- **The best evidence is whichever file was to hand.** `POST /runs` takes
  `resume_text` and grounds everything on it. If the strongest proof of a
  requirement is in a resume the candidate wrote two years ago and did not upload,
  the writer cannot use it, `gap_analyst` cannot see it, and the requirement is
  reported as a gap the candidate has to answer from memory.
- **`tailor-from-existing-resume` (#20) is the workaround, not the fix.** It offers
  the three most recent finished runs as starting points — which helps precisely
  because what the candidate needs is one accumulated record, and three recent
  documents is the closest thing to one that exists. It is a picker over a problem
  that should not require picking.
- **What the system knows about a person is scattered across N partial views.** Each
  run holds a resume shaped by one posting: the roles that mattered for that job,
  the bullets rewritten for that job's keywords. No document in the system holds
  the whole career, so no code can read it.

The product's defining constraint makes this worse rather than better. Because the
writer may only use the source resume and the confirmed answers, a candidate whose
source resume is thin gets a thin resume — even when the system has, in another
run's `answers` array, exactly the evidence that would have closed the gap.

## What Changes

This change builds the record. It adds no UI, calls no model, and changes nothing
about how a run works — those are #40, #41 and #42. What lands here is the domain
object, its storage, and its owner-scoped API.

- **`CareerProfile` — one per owner, the single source of truth about a candidate.**
  It holds a full-length `ResumeObject` (the career record), the `sources` it was
  built from, `provenance` linking a field to the sources that support it, and an
  `evidence` log of answers the candidate has confirmed in their own words.

- **The record is a `ResumeObject`, not a second resume shape.** The schema imposes
  no length limit — length is a knowledge-base rule about a _tailored_ document, not
  a property of the type. So the profile renders through every existing template,
  edits through the existing editor, and serializes with the existing helper, all
  without a line of new rendering code.

- **`resumeToText` moves to `libs/core`.** It is a pure function over `ResumeObject`
  that currently lives in `apps/web/src/features/tailor/resumeText.ts`, where the
  server cannot reach it — and grounding a run on the profile (#42) needs exactly
  that function on the server. Moving it is a prerequisite, not a cleanup.

- **`CareerProfileStore` port + Firestore adapter** at `career_profiles/{uid}`,
  owner-scoped in the same way `RunStore` is. Named in full because `ProfileStore`
  is already taken by the **account** profile (`user-profile`, #7), and two ports
  called the same thing in one composition root is a defect waiting for a tired
  afternoon.

- **`GET` / `PUT` / `DELETE /career-profile`** — owner-scoped, **unmetered**, and making
  **no model call**, for the same reason `PUT /runs/:id/presentation` is: nothing
  here generates text. `PUT` carries the version it read and a mismatch is refused,
  so two surfaces writing the same record cannot silently lose one's work.

- **A monotonic `version`.** Every write increments it. It exists so that a run can
  record which version of the profile grounded it (#42) — without that, editing the
  profile would silently rewrite the history of what a past run was grounded in, and
  the grounding record is the one thing this product cannot afford to lose.

## Capabilities

### New Capabilities

- `career-profile`: the accumulated, owner-scoped record of a candidate's career —
  its schema, its provenance and evidence, its storage, and its API.

### Modified Capabilities

- `domain-ports`: adds `CareerProfileStore`.
- `domain-model`: `resumeToText` becomes a domain helper over `ResumeObject`,
  reachable by server and client alike.

## Impact

- **Code**: `libs/core/src/lib/career-profile.ts` (new),
  `libs/core/src/lib/resume-text.ts` (moved from `apps/web`),
  `libs/core/src/lib/ports/career-profile-store.ts` (new);
  `apps/api/src/adapters/firestore-career-profile-store.ts` (new),
  `apps/api/src/routes/career-profile.ts` (new), `apps/api/src/composition.ts`,
  `apps/api/src/testing/in-memory-career-profile-store.ts` (new);
  `apps/web/src/features/tailor/resumeText.ts` is deleted and its two callers
  import from `@cvgs/core`.
- **API**: three new owner-scoped routes under `/career-profile`. No existing
  route changes.
- **LLM cost**: **zero.** No prompt, no node, no model call, no new call site.
  Nothing in this change can spend a token.
- **PII**: this is the change that creates the **densest and longest-lived personal
  data in the product**, and it is treated as such. See "PII impact" below.
- **Depends on**: `document-composition` (#37) for identity-addressed field paths.
  Provenance keyed by a **positional** path would silently re-target the moment a
  section moved, which is exactly the defect #37 exists to fix; introducing a
  second positional-path store first would mean migrating it twice.

## PII impact

The profile is a superset of every resume the candidate has ever given the product,
plus every answer they have ever typed, in one document. Two things follow.

**Retention is unbounded by design, and that is stated rather than assumed.** A run
is a transaction and expires; a career record is the thing the product exists to
maintain, and expiring it would silently destroy the value the candidate built. So
it is kept until the owner deletes it — and because that is a real trade, the owner
is given a delete that does not require deleting their account (`DELETE /career-profile`,
here) and is told plainly what is kept and why (in #40's surface).

**Everything else narrows.** The record lives at `career_profiles/{uid}`, is readable only
by its owner through the same owner-scoping `RunStore` uses, is never returned in
any listing, and never appears in a span, a log line or an error report — the uid
remains the only identifier that leaves the runtime (`sentry-observability`, #24).
`pii-retention-deletion` (#28) gains the `career_profiles` collection: account deletion
deletes the profile, and the change's proposal must name it.

## Non-goals

- **No model call, in any form.** Building a profile from an uploaded document is
  `profile-ingestion` (#41), where its cost and its metering are decided. This
  change deliberately ships a record that can only be written by hand, so that the
  storage, the ownership and the concurrency are settled before an LLM writes to it.
- **No UI.** `global-resume-surface` (#40) owns every pixel.
- **No change to tailoring.** `POST /runs` still takes `resume_text`; the profile is
  not yet consulted by anything. `profile-first-tailoring` (#42) makes it the
  default grounding source.
- **No export from the profile.** The record is the career, not a document to send
  an employer; export stays on tailored resumes, where the ATS guarantees apply.
- **One profile per owner.** A candidate switching between two unrelated careers is
  a real case and a different feature; solving it speculatively here would put a
  selector in front of every user to serve a few.
- **No sharing, no public profile, no import from third-party networks.**
