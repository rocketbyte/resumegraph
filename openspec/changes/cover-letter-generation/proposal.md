# Proposal: cover-letter-generation

## Why

The redesign surfaces a **Cover letters** section (#16), but there is no feature behind it yet.
Cover letters are a natural companion to the tailored resume: once a candidate has a resume
tailored to a posting and has answered the gap interview, the system already holds everything a
grounded, honest cover letter needs — the structured resume, the job requirements, and the
candidate's confirmed answers. This change adds cover-letter generation as a **new, first-class,
metered LLM capability**, deliberately ordered **last** in the redesign wave because it depends on
the resume workspace (#17) it generates from and is a new product line rather than a reskin.

## What Changes

- **ADD** capability `cover-letter`: generate a cover letter for an existing tailored-resume run,
  grounded **only** in that run's source resume, the job, and the candidate's confirmed answers —
  never inventing experience, and listing anything it could not honestly ground. A single LLM
  call, priceable and metered.
  - `libs/core`: a `CoverLetter` Zod schema (structured — recipient/greeting, body paragraphs,
    closing, plus a grounding audit of `still_missing` claims) and a `CoverLetterStore` port.
  - `libs/agents`: a `cover_letter_writer` use-case (one grounded LLM call behind `LlmPort`,
    injected `GUIDE` digest and model tier — no new SDK import).
  - `apps/api`: `POST /runs/:id/cover-letter` (SSE-streamed like the writer), owner-scoped and
    **metered in the same transaction** via the existing `UsageMeter`; `GET /cover-letters`
    (owner-scoped summaries) and read of a saved cover letter; a Firestore `CoverLetterStore`
    adapter (+ in-memory fake).
  - `apps/web`: the **Cover letters** section — pick one of your tailored resumes, generate,
    stream, view, and copy the letter — replacing the #16 placeholder.

## Impact

- **Owner:** `cover-letter` (new). Introduces the `CoverLetterStore` port (defined in `libs/core`,
  Firestore adapter in `apps/api`) — this change is its single owner. Adds one **new call site**
  for the `UsageMeter` (owned by `usage-metering-billing`, #8) and reuses the `LlmPort` Anthropic
  adapter and model routing (owned by `runs-api`, #6) with no changes to them.
- **Cost:** this **adds a billable LLM endpoint** — one grounded generation call per cover letter.
  It reuses prompt caching and the configured model tier (env-overridable), and reuses the
  already-captured run context (resume + answers) rather than re-analyzing, so no extra analyst
  calls. Because it is billable, it MUST be reachable only through the metering gate (#8): a cover
  letter reserves quota in the **same transaction** that creates it, exactly like a run — honoring
  the hard rule that no billable LLM endpoint is publicly reachable un-metered.
- **PII:** the generated cover letter is dense personal data (it restates the candidate's
  experience and the confirmed answers). It is stored owner-scoped in a new `cover_letters`
  collection. Its **retention TTL and hard-delete path are added to `pii-retention-deletion`
  (#19)**, which this change's ROADMAP entry names as a dependency for launch; the `GET
  /cover-letters` **list returns summaries only** (id, run id, created_at, target role) and never
  the letter body, so listing never widens exposure.

## Non-goals

- No standalone cover letters detached from a tailored-resume run — generation always grounds in an
  existing run, so it inherits that run's confirmed truth and never invents. (A from-scratch cover
  letter without a run is a separate future proposal.)
- No new template/PDF/LaTeX export for cover letters beyond copy-to-text; templated export is the
  render changes' concern (#20/#21) and can extend to letters later.
- No changes to the resume tailoring pipeline, its models, or its cost profile. No new billing plan
  or price — cover letters consume the existing per-plan run allowance.
