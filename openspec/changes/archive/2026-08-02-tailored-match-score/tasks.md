## 1. The derivation (`libs/core`)

- [x] 1.1 `libs/core` — `src/lib/match-score.ts`: `scoreAfterTailoring({ jobSpec, gapReport,
answers, stillMissing })` → integer. Weak = evidence `partial|none`; closed = weak AND
      non-empty answer AND not reported still missing; weight `must_have` 2 / `nice_to_have` 1 as
      one named constant; `after = before + (100 - before) * closedWeight / weakWeight`, rounded,
      clamped to `[before, 100]`. Framework-free, no I/O, no LLM.
- [x] 1.2 `libs/core` — still-missing matching in the same module: a requirement is reported missing
      when its `id` or its `text` appears case-insensitively in any `still_missing` entry. Keep it a
      named helper so the loose match is one documented decision, not a condition buried in a loop.
- [x] 1.3 `libs/core` — guard the degenerate cases: no requirements, no weak requirements (no
      division by zero), no answers, empty `still_missing`, a `gap_report` whose matches do not line
      up with the job spec's requirement ids.
- [x] 1.4 `libs/core` — export from `src/index.ts` and add `match_score_after` as `.optional()` to
      `RunViewSchema` and `RunSummarySchema` in `runs-contract.ts`. Optional is what keeps every
      existing client parsing.
- [x] 1.5 `libs/core` — `toRunSummary` in `run-summary.ts` derives `match_score_after` when the
      record has a `result`, a `gap_report` and a `job_spec`; absent otherwise. Derived on read, per
      design decision 2 — nothing is written to the record.
- [x] 1.6 `libs/core` — `src/lib/match-score.spec.ts` covering every scenario in the
      `domain-model` delta: raises on closed gaps, reaches 100 when all close, equals `before` with
      no answers, ignores a requirement the writer flagged, must-have outweighs nice-to-have
      (asserted as a comparison, not a magic number), never below `before`, never above 100, no weak
      requirements, and that the input it reads carries no resume text.

## 2. The API (`apps/api`)

- [x] 2.1 `apps/api` — `src/routes/runs.ts`: `GET /runs/:id` computes `match_score_after` in the
      `RunView` projection when the run has a result. `GET /runs` needs no change — it goes through
      `toRunSummary` (1.5).
- [x] 2.2 `apps/api` — emit a `score` SSE event carrying the derived score after the existing
      `result` event in `POST /runs/:id/answers`. Nothing about `delta`, `result` or `error`
      changes; a failed write emits no score.
- [x] 2.3 `apps/api` — tests: a finished run's view carries both scores; an unfinished one carries
      only the original; a run whose record predates this change is scored on read (a stored record
      with no new field); the stream emits `score` after `result` and not on failure; and no extra
      LLM call is made (assert the fake LLM's call count is unchanged).

## 3. The live flow (`apps/web`)

- [x] 3.1 `apps/web` — `src/api.ts`: `submitAnswers` reads the `score` frame and returns it
      alongside the `TailoredResume`. Keep the return type additive so nothing that ignores the
      score breaks.
- [x] 3.2 `apps/web` — `src/hooks/useRun.ts`: hold `matchScoreAfter` beside the existing
      `matchScore`; set it when the stream reports it. `matchScore` keeps meaning "before" — do not
      overwrite it, the review needs both.
- [x] 3.3 `apps/web` — `src/hooks/useRun.ts` / `api.ts` tests: the after score lands in state when
      the stream carries it, and its absence leaves the flow working exactly as before.

## 4. The surfaces (`apps/web`)

- [x] 4.1 `apps/web` — `features/tailor/TailorWorkspace.tsx` `ReviewStep`: the ring shows the after
      score; the panel shows `before → after` with the delta; each number labelled for what it
      measures. Replace the current "Measured against the posting before tailoring" caption, which
      moves to the before number where it is true.
- [x] 4.2 `apps/web` — `ReviewStep` falls back to the before score, labelled as the original's, when
      no after score is available. A saved resume opened from the library must never show an
      unlabelled number.
- [x] 4.3 `apps/web` — `components/DocumentCard.tsx`: show `match_score_after` when present, else
      `match_score`, with the badge making clear which. `routes/SavedResume.tsx`: same preference for
      the score ring.
- [x] 4.4 `apps/web` — `components/InterviewAside.tsx` is unchanged by design; add a comment saying
      why (no after score exists mid-interview) so the omission reads as a decision.
- [x] 4.5 `apps/web` — tests: the review shows the after score and the movement; the fallback path
      shows the before score labelled; a finished card shows the after score and an in-flight one the
      before score.

## 5. Verification

- [x] 5.1 `pnpm nx run-many -t lint typecheck test --all` green, then `pnpm nx format:check` —
      formatting is a CI gate and has failed a run before.
- [x] 5.2 Confirm nothing regressed in the contract: no required field added, no SSE event renamed,
      no Firestore write introduced, `GapReportSchema` / `TailoredResumeSchema` / prompts untouched
      (`git diff` over `libs/agents` and `libs/core/src/lib/{gap,tailoring,job}.ts` is empty).
- [ ] 5.3 Walk a real run end to end and confirm the review shows a _changed_ score, and that
      reopening it from the Resumes list shows the same number.
- [x] 5.4 `openspec validate tailored-match-score --strict` passes.
