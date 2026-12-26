## 1. Writer

- [x] 1.1 `libs/core`: find the roles with room and the must-haves missing from the summary, with one test.
- [x] 1.2 `libs/agents`: ask once for a fuller draft, with one test.

## 2. Measure

- [x] 2.1 **Owner:** approve a budget for the paid runs. $0.82, a total of $12.50.
- [x] 2.2 Tune, then judge the writer. Adopt it only if no measure is worse than #181's writer beyond the baseline's spread and it passes its gate.
      Judged on 2026-12-26: one miss, the summary copied from the bullets (8.2%, allowed 7.6%). Corrected after it, and a pass without judges meets every measure taken in code. The owner accepted it on 2026-12-26 without a second judged run; the gates are unchanged.

## 3. Close

- [x] 3.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing` and `pnpm nx format:check`.
- [x] 3.2 Update `docs/ai-efficiency.md` and the report.
