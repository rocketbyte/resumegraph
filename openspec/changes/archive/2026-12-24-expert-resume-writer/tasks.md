# expert-resume-writer — Tasks

- [x] 1.1 `libs/core/resume-quality.ts`: bullet budget, `enforceBulletBudget`, figure and employer
      checks, jargon list, `qualitySignals`, with tests.
- [x] 1.2 Knowledge base v2026.2 rules (interpolating the constants); `buildGuide` dimension subset.
- [x] 1.3 `JobSpec.role_profile` (defaulted); bounded `changes` description.
- [x] 2.1 Prompts: role profile in `job_analyst`, question craft in `gap_analyst`, the writer's
      expert brief; per-node guide slices.
- [x] 2.2 Writer node: combined verify (placements + figures + employers), budget enforcement,
      quality signals on the span.
- [x] 2.3 Agent tests: prompts carry the slices and the brief; verification repairs; budget.
- [x] 2.4 Titles, dates, certifications and schools verified; stuffed skills dropped; years of
      experience allowed from the dates; lead-bullet relevance signal.
- [x] 2.5 Cover letter: figure check and its own guide slice.
- [x] 2.6 Quality gate on the gated smoke test.
- [x] 3.1 `nx run-many -t test typecheck lint`, `nx format:check`,
      `openspec validate expert-resume-writer --strict`.
