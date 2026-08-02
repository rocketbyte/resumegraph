## 1. The contract (`libs/core`)

- [ ] 1.1 `RunSourceSchema` — `{ kind: 'profile' }` | `{ kind: 'text', resume_text }`. A
      discriminated union, so the request names which case it is rather than implying it by an
      absent field.
- [ ] 1.2 `CreateRunRequestSchema` — `job_text` required, `source` optional. Absent means the record.
- [ ] 1.3 Accept the legacy shape: a bare `resume_text` parses as `{ kind: 'text', … }`. One comment
      naming the deprecation window and what removes it, so the branch cannot become permanent by
      being unexplained.
- [ ] 1.4 `RunGroundingSchema` on the run record — `{ kind, profile_version? }`. Optional: a run from
      before this change has none, and its absence means the document supplied with the request.
- [ ] 1.5 `profileToGroundingText(profile)` — `resumeToText` plus the evidence log, labelled as
      evidence. Pure; the same record always yields the same string.
- [ ] 1.6 `profileHasContent(profile)` — false when every section is placeholder or empty. The rule
      the flow and the API both need, defined once.
- [ ] 1.7 Tests: the union round-trips; the legacy shape parses; grounding text is deterministic and
      keeps evidence distinguishable from résumé content; a placeholder-only record has no content.

## 2. The API (`apps/api`)

- [ ] 2.1 `POST /runs` — resolve the source before reserving. A run that cannot be grounded is
      refused **before** the meter is touched and before any model call.
- [ ] 2.2 Record source is the profile: load it, refuse with a distinguishable response when absent
      or empty, build the grounding text, and store both the text and
      `{ kind: 'profile', profile_version }`.
- [ ] 2.3 Document source: unchanged behavior, stored as `{ kind: 'text' }`.
- [ ] 2.4 `GET /runs/:id` carries the grounding it recorded. Additive and optional — an older client
      keeps parsing the response.
- [ ] 2.5 Route tests: no record → refused, zero model calls, zero reservations; empty record → the
      same; populated record → grounded on its text; legacy shape → still works; an older run without
      the field → still readable.
- [ ] 2.6 A run's stored grounding is unchanged by a later profile write. Assert it directly — this
      is the guarantee the whole snapshot decision exists for.

## 3. The flow's shape (`apps/web`)

- [ ] 3.1 `TailorWorkspace` — steps derived from whether a record exists. With one: **Target job →
      Interview → Review**. Without: the record-building step first. Never a hybrid, never a
      pre-satisfied step.
- [ ] 3.2 The no-record state: what a career record is, and both ways to make one — add a résumé, or
      start from scratch — routing into #40 and #41 rather than duplicating them.
- [ ] 3.3 The empty-record state: the record exists and says nothing; link to it. Distinct copy from
      "no record", because they are different problems with different fixes.
- [ ] 3.4 Loading the record is not a blocking spinner over the whole flow — the job textarea is
      usable while it resolves, since nothing about pasting a posting depends on it.

## 4. The job step (`apps/web`)

- [ ] 4.1 The statement: what is being tailored, when the record was last updated, and a link to it.
      The date is what makes the sentence actionable.
- [ ] 4.2 The override: off by default, revealing the uploader. Labelled by the candidate's reason
      ("use a different résumé for this job"), not by the mechanism.
- [ ] 4.3 `useRun.start` sends the source it was told to send. No inference from which fields are
      populated.
- [ ] 4.4 Tests: default posts no source; override posts the document; the record's link works; the
      date renders from the record.

## 5. Remove the picker (`apps/web`)

- [ ] 5.1 Delete the three-most-recent radio group and its `listRuns`/`getRun` fetch from
      `IntakePanel`, and the dropzone from the default path. Deleted, not hidden behind a flag —
      a removed control that is still in the bundle is a control that comes back.
- [ ] 5.2 What remains of `IntakePanel` becomes the no-record and one-off uploader, or is replaced by
      them. Whichever is less code.
- [ ] 5.3 Remove the picker's tests and add the tests for what replaced it. Assert `GET /runs` is no
      longer called from the tailoring flow's first step.
- [ ] 5.4 Confirm `GET /runs` still serves the documents list unchanged — the endpoint stays; only
      this caller goes.

## 6. Keeping a one-off résumé (`apps/web`)

- [x] 6.1 After a run grounded on a one-off document, the review step offers to add it to the record.
      `AddToRecordCard` in the review aside. Today every run qualifies, since runs are not yet
      grounded on the record; when they are, the offer narrows to the one-off path.
      One line, declinable, never automatic.
- [x] 6.2 Accepting routes into #41's ingestion with its normal review and its normal allowance.
      `POST /career-profile/sources { run_id }` → the existing `MergeReview` on the record's screen.
      Nothing is written here: the proposal is reviewed before it lands.
- [x] 6.3 Tests: the offer appears, accepting sends the run id and hands off to the merge review
      without writing, no-record points at starting one, quota says tailoring is unaffected, and a
      failure says the record is untouched. (5 tests)

## 7. Cost (`apps/api`, measurement)

- [ ] 7.1 Price the expectation first, in writing: expected added tokens per run for a record of a
      given size, on `gap_analyst` and `writer`.
- [ ] 7.2 Then measure a real run against a populated record, per node, using the usage logging #11
      added. Record both numbers.
- [ ] 7.3 If measurement materially exceeds the expectation, design the bounded projection **from the
      number**. This task is not "consider optimizing" — it either records a measurement that is
      fine, or it produces a design.
- [ ] 7.4 Check prompt caching still lands on the intended breakpoint now that the prefix has grown.

## 8. Verification

- [ ] 8.1 `openspec validate profile-first-tailoring --strict` passes.
- [ ] 8.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 8.3 Deploy order rehearsed: API first (both shapes accepted), then the bundle. Verify an old
      bundle against the new API succeeds.
- [ ] 8.4 In a browser, all four states: no record; empty record; populated record (paste a posting,
      go straight to the interview); populated record with the one-off override.
- [ ] 8.5 Edit the record, then reopen a résumé generated before the edit — confirm it is unchanged
      and reports the version it used.
