# ai-cost-and-speed — Tasks

Tests stay few: only behavior a user or the bill would notice. Checks and benchmark runs happen on the homelab, never on the Mac.

## 1. Count correctly (nothing a model sees changes)

- [x] 1.1 `libs/agents`, `libs/core`: sum usage over every attempt; errors carry the usage spent; return attempts, models and duration. One test: a rejected attempt and a failed step are both counted.
- [x] 1.2 `apps/api`: `logUsage` records model, attempts, duration and outcome; log failed steps and `/runs/import`.
- [x] 1.3 `apps/api`: record time to first token in the adapter's result for the benchmark.

## 2. Benchmark

- [x] 2.1 `apps/api`: 12 made-up tailoring cases with their expected results (design D2), plus translation, import, merge and letter inputs from the same people.
- [x] 2.2 `apps/api`: `api:ai-benchmark` runner — recording wrapper, dated price table, spending limit, `--dry-run`, step and candidate selection, numbers-only results.
- [x] 2.3 `apps/api`: quality gates per step, reusing the product's own checks and `qualitySignals`.
- [x] 2.4 `apps/api`: judge for invented details (writer, letter), and blind comparison in random order (writer, letter, translator).
- [x] 2.5 `apps/api`: report generator — per step before, after and percentage; cold and warm cost; tokens counted by one tokenizer.
- [x] 2.6 **Owner:** approve the dry-run estimate and the $10 limit.
- [x] 2.7 `apps/api`: run the baseline on the unchanged prompts and models, and commit `docs/ai-benchmark/baseline.json`. **Nothing below is merged before this.**

## 3. One configuration file

- [x] 3.1 `libs/agents`: `ai-steps.ts` with its Zod check and `aiStep(name)`; move `job_analyst`, `gap_analyst` and `writer` in, unchanged.
- [x] 3.2 `libs/agents`: move the letter, translator, structurer, merger and correction messages in, unchanged. Replace `ModelRouting`.
- [x] 3.3 `libs/agents`: compare every request with the one before the move; they must be byte-identical (temporary check, not committed). One lasting test: the shipped configuration is valid.
- [x] 3.4 `apps/api`: remove `routingFromEnv` and the `CVGS_*_MODEL` variables from code, `.env.example` and docs.
- [x] 3.5 `apps/api`: `api:ai-prompts` prints what each step sends.

## 4. Speed

- [x] 4.1 `libs/core`, `apps/api`: `effort` and `thinking` on the port, sent explicitly by the adapter; handle `schema_enforcement_failed`.
- [x] 4.2 `apps/api`: stream from the provider, grouped to about ten events a second, with the full answer validated as before.
- [x] 4.3 `libs/agents`, `apps/api`: signal a new attempt and send `restart` from the resume and letter streams. One route test.
- [x] 4.4 `apps/web`: clear the draft on `restart`. One test on the writing screen: no mixed text.
- [x] 4.5 Look at the writing screen on Offload with a real run, within the approved budget.

## 5. Fewer tokens (each measured alone, kept only if its gate passes)

- [x] 5.1 `libs/core`, `libs/agents`: stop requesting `verdict`; keep it readable on old runs.
- [x] 5.2 `libs/core`, `libs/agents`: test the gap analysis without `resume_proof`, then with a short quote, and keep the cheapest that passes.
- [x] 5.3 `libs/agents`, `apps/api`: ask for `roles` only when there is no career profile.
- [x] 5.4 `libs/agents`: one translator schema for every request. Confirm with a live cache read.
- [x] 5.5 `libs/agents`: compact requirement lines for the gap analysis, writer and letter.
- [x] 5.6 `libs/agents`: remove instructions stated twice from the writer, letter and structurer prompts.
- [x] 5.7 `libs/agents`, `apps/api`: set cache marks per step from the measured correction and reuse rates.

## 6. Models

- [x] 6.1 `libs/agents`: last attempt and refusals go to the fallback model. One test for each.
- [x] 6.2 `apps/api`: compare candidates for the job analysis, structurer, translator and merger; set the winners.
- [x] 6.3 `apps/api`: compare candidates for the gap analysis; set the winner.
- [x] 6.4 `libs/agents`, `apps/api`: tune the writer's prompt for Haiku 5.5, then compare candidates for the writer and the letter. If the writer fails its gate, it stays on Sonnet 5.
- [x] 6.5 **Owner:** read six before/after resume pairs and approve the writer's model. Approved on 2026-12-26 as an exception, from the measured results: it keeps 92.2% of the stated figures where the gate needs 93.6%.
- [x] 6.6 `libs/agents`: set the writer, the letter, every fallback and every output limit.
- [x] 6.7 `apps/api`: measure the detail a resume keeps (`figures_kept` and `terms_kept` in the writer's gate, `words_per_bullet` in the report) and score the saved outputs again without calling a model.
- [x] 6.8 `libs/agents`: have the writer keep every detail the source states, without inventing more, and measure it against the baseline and against the version before this fix.

## 7. Report and close

- [x] 7.1 `apps/api`: run the final benchmark and commit `docs/ai-benchmark/final.json`.
- [x] 7.2 `docs/ai-efficiency.md`: the per-step report, targets met or missed, candidates rejected and why, total benchmark spend.
- [x] 7.3 Update `docs/unit-economics.md`, `apps/api/README.md`, the model section of `CLAUDE.md`, and the cost lines in `openspec/config.yaml` and `openspec/ROADMAP.md`.
- [x] 7.4 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm exec tsc -b apps/web/tsconfig.spec.json` and `pnpm nx format:check`.
- [ ] 7.5 **Owner:** two weeks after the deploy, compare production's usage logs and quality signals with the weeks before.
