## 1. Evidence

- [x] 1.1 `docs/resume-practice.md`: what sources recommend, how strong each is, and where they disagree.

## 2. Rules and writer

- [x] 2.1 `libs/core`: change the rules on the summary, skills and headline, add the one on limits, and raise the version. Spanish text in `apps/marketing`.
- [x] 2.2 `libs/core`: `tidySkills`, with one test. `libs/agents`: use it in the writer.
- [x] 2.3 `libs/agents`: writer prompt.

## 3. Measure

- [x] 3.1 `apps/api`: `skills_repeated`, `summary_repeats` and `limits_stated`, and score the saved outputs again.
- [ ] 3.2 **Owner:** approve a budget for the paid runs.
- [ ] 3.3 Tune, then judge the writer and the letter. Keep the change only if both pass.
- [ ] 3.4 **Owner:** read six resume pairs.

## 4. Close

- [ ] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing` and `pnpm nx format:check`.
- [ ] 4.2 Update `docs/ai-efficiency.md` and the report.
