## 1. Role identity and the attribution vocabulary (`libs/core`)

- [x] 1.1 `attribution.ts`: `roleKey(entry)` from `normalizeEmployer`/`normalizeTitle` + raw
      dates — the same rules `sameRole` matches on, so attribution and merging agree.
- [x] 1.2 `indexOfRole` / `findRole` — resolve a key against a resume.
- [x] 1.3 `RoleOptionSchema` + `roleOptions(resume)` — the closed choice list, de-duplicated
      on the key so two entries the merge would call one role are offered once.
- [x] 1.4 `AnswerAttributionSchema` — discriminated union over `roles` (min 1 key),
      `outside_work`, `role_not_in_record`, `general`.
- [x] 1.5 `attributedRoles` / `isPlaceable` — only `roles` may become a bullet.
- [x] 1.6 `reconcileAttribution` — drop keys the record no longer holds; degrade to
      `role_not_in_record` rather than to a guess.
- [x] 1.7 Tests: normalization, promotions and two stints stay distinct, stability under
      reordering, degradation. (16 tests)

## 2. The placement check (`libs/core`)

- [x] 2.1 `AnswerPlacementSchema` on `TailoredResume` — `{ entry_index, requirement_ids }`,
      a side-channel so `bullets` stays `string[]`.
- [x] 2.2 `placementViolations(tailored, placements, attributions, grounding)` — pure.
- [x] 2.3 Lenient employer fallback when the writer drifted a title, so cosmetic drift is not
      a repair storm at writer prices (#11).
- [x] 2.4 `describeViolations` — identifiers and the rule only; no PII.
- [x] 2.5 Tests, including the PII assertion on the message. (13 tests)
- [x] 2.6 End-to-end test: attributed answer → writer placement → merged into the right entry
      of the record, and the harm demonstrated when it is not. (5 tests)

## 3. Carrying it through the pipeline (`libs/agents`)

- [x] 3.1 `deriveQuestions(gap, job, grounding?)` — attach `role_options`; still pure, no LLM.
- [x] 3.2 `WriterAnswer` gains `attribution` + `roles`; `writerMessages` renders a `WHERE:`
      line per answer, by employer and title rather than by opaque key.
- [x] 3.3 `WRITER_SYSTEM`: placement is not the writer's to decide, and declare what you used.
- [x] 3.4 `callWithRepair` gains an optional `verify` — a semantic check inside the existing
      budget, with its own `SemanticRepairExhaustedError` so the log distinguishes "could not
      produce the shape" from "would not obey the constraint".
- [x] 3.5 `makeWriter` runs the check when the run has grounding; reports
      `cvgs.placements` / `cvgs.placements_rejected` as counts.
- [x] 3.6 `WriteInput.grounding` through the graph.
- [x] 3.7 Tests: accepted, rejected-then-corrected, message carries no PII, budget bounded,
      unplaceable refused, skipped without grounding. (6 tests)

## 4. The API (`apps/api`)

- [x] 4.1 `POST /runs` reads the career profile for role options — no model call, and none of
      #41's ingestion allowance spent.
- [x] 4.2 `POST /runs/:id/answers` re-derives the options server-side and reconciles each
      attribution against the record, so a key the record does not hold cannot survive the trip.
- [x] 4.3 Attribution stored on `InterviewAnswer` and passed to the writer with `grounding`.
- [x] 4.4 Tests: roles offered, none without a record, stored and resolved, a fabricated key
      refused, an older client with no attribution still accepted. (5 tests)

## 5. The interview (`apps/web`)

- [x] 5.1 "Where did you do this?" — multi-select over the roles, exclusive radio for the
      three non-role answers. Nothing pre-selected.
- [x] 5.2 Submit stays disabled until the candidate places the answer, when roles are offered.
- [x] 5.3 The control is absent when there are no roles to name.
- [x] 5.4 The transcript shows the placement back, so a wrong one can be noticed.
- [x] 5.5 `useRun` carries `{ answer, attribution }` and still posts ONE batch.
- [x] 5.6 Client defaults a missing `role_options`, so a tab open across the deploy finishes.
- [x] 5.7 Tests: gating, one role, two roles, outside work, no-record path. (5 tests)

## 6. The cover letter (`libs/agents`, `apps/api`)

- [x] 6.1 `InterviewAnswer.attributed_roles` — the roles resolved once at capture, so every
      later reader reads a label rather than re-resolving a key against a record edited since.
- [x] 6.2 `renderAttribution` exported and used by BOTH grounded writers. A cover letter names
      employers in prose, so a misattribution there is the same false claim in the document a
      hiring manager reads most closely.
- [x] 6.3 `COVER_LETTER_SYSTEM`: never attribute an answer to an employer the candidate did
      not name.
- [x] 6.4 `POST /runs/:id/cover-letter` passes attribution + resolved roles through.
- [x] 6.5 `WRITER_SYSTEM`: a named role may be absent from the resume being rewritten — the
      candidate chose from their whole record — and adding it would be inventing an employer.
      Send it to `still_missing` instead.
- [x] 6.6 Tests: the letter is told the job; an untied answer is marked untied. (2 tests)

## 7. The record (`libs/core`)

- [x] 7.1 `EvidenceEntry.attribution`, optional — absent means unplaced, never inferred.
- [x] 7.2 `unplacedEvidence` / `evidenceAtRole`, both reconciling against the live resume.

## 8. Verification

- [x] 8.1 `nx run-many -t typecheck test lint` across all five projects — green.
- [x] 8.2 `nx format:check` — clean.
- [ ] 8.3 Measure a real run against a populated record and confirm the added prompt line and
      any repair attempts against the #11 baseline. BLOCKED: the `ANTHROPIC_API_KEY` in `.env`
      returns 401, the same blocker `deploy-readiness` 5.6 records.
- [ ] 8.4 Wire `EvidenceEntry.attribution` at capture time — belongs to `profile-learning-loop`
      (#44), which owns the only code that writes evidence. The field and its readers are ready.
