# Design: web-resume-workspace

## Context

`web-tailoring-flow` (#10) built `useRun` (`intake → analyzing → interview → writing → review`),
the SSE client, and `IntakePanel`/`InterviewPanel`/`ResumeView`. #14 gave us tokens/primitives,
#16 gave us the shell, routing, and the auth gate. This change reshapes the flow into a staged
workspace and adds a persistent library over the runs the backend already stores. The `useRun`
state machine and SSE client are reused as-is — this is presentation plus a list endpoint.

## Goals / Non-Goals

**Goals**
- A guided, staged tailoring workspace (Upload → Interview → Review) inside the shell.
- A dropzone-based upload that feels effortless; job paste alongside.
- A review that reads as a finished, ATS-ready resume with the honesty audit intact.
- A Resumes library: see, reopen, and start tailored resumes; owner-scoped, summary-only list.

**Non-Goals**
- Template gallery / PDF / LaTeX export (#20/#21); cover letters (#18); deletion (#19); any change
  to the interview/writer pipeline.

## Workspace flow (tailoring-ux redesign)

- **Entry:** the Resumes section's "Tailor a new resume" (and the Dashboard CTA) open the
  workspace. A **stepper** shows Upload → Interview → Review, driven by `useRun`'s phase.
- **Upload step:** a `Dropzone` (drag/drop + click, from #14) for the resume file, with a
  paste-text fallback, and a job-description `Textarea` beside it. Continue is gated on both
  (unchanged rule), now with clearer affordance and file preview/replace.
- **Interview step:** the existing one-at-a-time questions, presented on `Card`s with progress
  ("Question 3 of 7"), a free-text answer, and Back/Next; the batch submits on the last answer.
- **Analyzing/Writing:** branded progress with a `Spinner` and the streamed writer deltas as
  subtle live status (not a raw `<pre>`).
- **Review step:** render the `ResumeObject` as a **document-styled, ATS-ready** resume (single
  column, clear section order, quantified bullets) with:
  - a **match score** `Badge` and target role,
  - the **change audit** (what was tailored) and **`still_missing`** (honestly ungrounded),
  - a **Transform/copy** affordance: copy as plain text / markdown (ATS-paste-safe). Templated PDF
    export is deferred to #20/#21; this step makes the finished resume usable now.
- **Auth chrome relocation:** the flow no longer renders its own header sign-in/out control — the
  shell (#16) owns the account menu and the auth gate. `useRun`'s 401 handling still surfaces a
  signed-out condition, which the shell's gate turns into the entry page.

## Resume library (`resume-library`)

- The **Resumes** route lists the caller's runs, newest first, each row a `Card`: target role,
  match-score `Badge`, created date, status. Selecting a row opens that run's review
  (`GET /runs/:id`, existing). A prominent "Tailor a new resume" starts the workspace.
- Empty state (no runs yet): a friendly panel that routes into a first run.
- The list is **summary-only** — the row data never includes resume text or answers.

## Server support (`runs-api` MODIFIED)

- `RunStore` gains `listByOwner(ownerId): RunSummary[]` (port added in `libs/core`, Firestore
  adapter in `apps/api`, in-memory fake updated for dev/tests).
- `GET /runs`: owner-scoped, returns `RunSummary[]` — `{ id, created_at, target_role?,
  match_score?, status }` only. It MUST NOT return resume text or answers, and MUST NOT return
  runs owned by another user. A `RunSummary` schema is added to `@cvgs/core` (single source; the
  UI types the list from it).

## File plan

```
libs/core/src/…                         # + RunSummary schema; RunStore.listByOwner on the port
apps/api/src/routes/runs.ts             # + GET /runs (owner-scoped, summaries)
apps/api/src/adapters/… (Firestore + in-memory RunStore)  # + listByOwner
apps/web/src/api.ts                     # + listRuns() typed over @cvgs/core
apps/web/src/features/tailor/Workspace.tsx   # stepper container over useRun
apps/web/src/features/tailor/UploadStep.tsx  # Dropzone + job textarea (gated Continue)
apps/web/src/features/tailor/InterviewStep.tsx
apps/web/src/features/tailor/ReviewStep.tsx  # ATS-ready document + audit + copy affordance
apps/web/src/routes/Resumes.tsx         # library list + new-run entry (replaces #16 placeholder)
```

## Decisions

- **Reuse `useRun` and SSE untouched.** The state machine already models the stages; the redesign
  maps phases to stepper steps. Lower risk, existing tests stay valid.
- **List is summary-only, by construction.** The endpoint returns a `RunSummary` shape that has no
  text fields, so a listing can never widen PII exposure — the strongest place to enforce it is the
  schema, not the UI.
- **List endpoint modifies `runs-api`, not a new capability.** Owner-scoped run access already
  lives in `runs-api`; adding a list is an extension of that same capability and adapter, keeping
  single ownership of `RunStore`.
- **"Transform/download" is copy-to-ATS now, templated export later.** Real PDF/LaTeX export needs
  the render engine (#20/#21); shipping a plain-text/markdown copy makes the resume usable without
  pre-empting that ownership.
- **Auth chrome belongs to the shell.** Removing the flow's own header control avoids two surfaces
  claiming the sign-in/out affordance (overlap reconciliation with #16).

## Risks / Trade-offs

- [ATS-ready rendering fidelity] → the review styles the structured object with the knowledge-base
  formatting rules (single column, section order, quantified bullets); it is presentation of an
  already-correct object, so no new correctness risk.
- [List growth] → `GET /runs` returns summaries and can be capped/paginated later; initial version
  returns the caller's recent runs, ordered by `created_at` desc.
- [Reopen fetches full run] → full resume text is fetched only on explicit open of one run, keeping
  PII exposure narrow.

## Migration Plan

Additive on the server (`GET /runs`, `listByOwner`, `RunSummary`) — no data migration; existing
runs already have the summary fields. On the web, the workspace components replace the flat panels
and the Resumes route replaces the #16 placeholder. Rollback = restore the flat panels and drop the
list endpoint; stored runs are unaffected.
