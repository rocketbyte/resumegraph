## 1. Building evidence from a run (`libs/core`)

- [ ] 1.1 `evidenceFromAnswers(run, now)` — pure. Maps each confirmed answer to an entry carrying its
      question, the run id and the timestamp. The answer text passes through untouched; assert it
      byte-for-byte, because "we do not reword" is the requirement.
- [ ] 1.2 Skip empty answers. A question the candidate passed on is not testimony, and storing an
      empty entry would make the record claim coverage it does not have.
- [ ] 1.3 `captureEvidence(profile, entries)` — pure; appends, de-duplicating by run and requirement
      so a retry cannot double-write.
- [ ] 1.4 `AnswerCaptureSchema` on the user preference, defaulting to on.
- [ ] 1.5 Tests: verbatim round-trip; empties dropped; idempotent on repeat; an unfinished run yields
      nothing.

## 2. Capture on completion (`apps/api`)

- [ ] 2.1 In `POST /runs/:id/answers`, after the result is stored and streamed, capture the answers
      into the record — respecting the preference.
- [ ] 2.2 **After**, never before or during: the candidate's resume is the expensive thing and must
      not be at risk from a record write.
- [ ] 2.3 Failures are caught, logged for operators, and never surfaced as a failed run. A version
      conflict retries once, then gives up quietly — a lost capture costs one re-asked question.
- [ ] 2.4 Nothing from `result` is captured. Assert it: after a run, the record holds the answers and
      contains no bullet from the tailored resume.
- [ ] 2.5 Route tests: capture on; capture off; a failing store; a version conflict; a repeated
      submission.

## 3. Telling the candidate (`apps/web`)

- [ ] 3.1 Review step: which answers were kept, that they are kept until deleted, and a link to the
      record. Absent entirely when capture is off or nothing was captured.
- [ ] 3.2 Interview: the count of requirements the record already covered, projected from the
      `gap_report` the run already holds. No model call, no new field.
- [ ] 3.3 Nothing covered ⇒ no statement. Reporting zero is noise where silence is accurate.
- [ ] 3.4 Tests for all three, including the capture-off path showing neither disclosure.

## 4. Managing evidence (`apps/web`)

- [ ] 4.1 On the Global resume screen: the evidence list — question, text, date, source run —
      structurally distinct from the document, so nothing suggests it is resume content.
- [ ] 4.2 Remove an entry through `PUT /career-profile` with its version check. No second write path
      and no dedicated endpoint.
- [ ] 4.3 No edit affordance anywhere on an entry. Asserted, because "deletable but not editable" is
      the decision and a stray input would quietly undo it.
- [ ] 4.4 One line stating the retention, on the screen where the entries are.

## 5. The switch (`apps/web`, `apps/api`)

- [ ] 5.1 Settings: one control, in plain language — what is kept, why, and for how long.
- [ ] 5.2 It states that turning it off does not delete what exists, and links to the evidence list.
- [ ] 5.3 Persisted with the existing preferences; defaults to on for existing and new accounts
      alike.
- [ ] 5.4 Tests: off suppresses capture and the review disclosure; existing evidence survives being
      switched off.

## 6. Retention (`openspec`)

- [ ] 6.1 Add to `pii-retention-deletion` (#28)'s scope: evidence on the career record is retained on
      the **record's** terms, not the run's, and account deletion removes it with the record.
- [ ] 6.2 Note that no backfill of historical runs is performed — a deploy does not ingest a
      candidate's past answers.

## 7. Verification

- [ ] 7.1 `openspec validate profile-learning-loop --strict` passes.
- [ ] 7.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 7.3 The loop, end to end in a browser: run against a posting, answer three questions, see the
      disclosure, find the three entries on the record — then run against a **similar** posting and
      confirm the interview is shorter and says why.
- [ ] 7.4 Delete one entry, run again, and confirm the corresponding question comes back. The loop
      has to be reversible to be trustworthy, and this is the test of it.
- [ ] 7.5 Confirm the token count per run does not rise from this change alone, and note whether the
      shorter interview lowers it.
