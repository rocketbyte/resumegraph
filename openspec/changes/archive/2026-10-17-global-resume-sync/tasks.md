# Tasks — global-resume-sync

- [x] 1.1 (libs/core) `applyMergePlan` merges every field; `added` paths; detail conflicts
      scoped to `profile`; `summarizeMerge` counts `new_details`.
- [x] 1.2 (libs/core) `finishedResume` and `shownResume` (`finished-resume.ts`).
- [x] 1.3 (libs/core) `carryFromRecord` and `presentationFromRecord` (`from-record.ts`); the run
      port gains `resume_source`.
- [x] 2.1 (apps/api) Adding a run merges `shownResume`; proposals count new details.
- [x] 2.2 (apps/api) `POST /runs` with no document marks `resume_source`; the rewrite carries the
      record.
- [x] 3.1 (apps/web) The merge review labels name, email, phone and location conflicts, and
      shows new details (EN and ES).
- [x] 4.1 Tests: `merge.spec.ts`, `finished-resume.spec.ts`, `from-record.spec.ts`,
      `global-resume-sync.spec.ts`, `MergeReview.spec.tsx`.
- [x] 4.2 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing`,
      `tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`.
