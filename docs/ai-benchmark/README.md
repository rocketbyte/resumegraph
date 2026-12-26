# The AI benchmark

It runs the product's own AI steps on 12 made-up people and records what each step costs, how long
it takes and how good the result is. Use it before changing a prompt, a model or a setting.

**A run calls paid models.** Get the owner's approval of the estimate first. It never runs in CI.

```bash
# What a run would cost. Free: it calls nothing.
pnpm nx run api:ai-benchmark --dry-run

# The product as it is today, before anything changes.
pnpm nx run api:ai-benchmark --label baseline --limit 10

# One cheaper model for one step, checked against the baseline.
pnpm nx run api:ai-benchmark --label writer-haiku --limit 10 --repeats 1 \
  --steps writer --candidate writer=claude-haiku-5-5 --against baseline

# A measure was added: score what an earlier run wrote again. Free.
pnpm nx run api:ai-benchmark --rescore baseline

# The product after the change, then the before and after of every step.
pnpm nx run api:ai-benchmark --label final --limit 10 --against baseline
pnpm nx run api:ai-benchmark --report
```

`ANTHROPIC_API_KEY` comes from `.env`. A run measures the configuration in
`libs/agents/src/lib/ai-steps.ts`, or what `--candidate` names: `step=model` (not reasoning) or
`step=model:low` (reasoning at that effort). Repeat it, or separate with commas, for several steps.

**While changing a prompt, add `--no-judges`**: a writer pass then costs a few cents. The gate still
fails, because it was not judged, but it lists what got worse. Judge the version you want to keep.

## The spending limit

`--limit` is in US dollars and counts **every run so far**, not only this one. The total is in
`tmp/ai-benchmark/spent.json`; delete that file to start a new budget, once the owner has approved one.

Before each call, the most it could cost is set aside. A call that does not fit is not started, and
the run stops. It also stops when the provider refuses the key or fails five runs in a row.

Results are saved after every run and marked `"complete": false` until everything is measured and
judged. **The same command goes on from there** and pays only for what is missing, so change nothing
in between; `--overwrite` starts again. Only one run can be in progress at a time.

## Where things go

| What                                         | Where                                     | Committed |
| -------------------------------------------- | ----------------------------------------- | --------- |
| Results of `baseline` and `final`            | `docs/ai-benchmark/{baseline,final}.json` | yes       |
| The before and after of every step           | `docs/ai-benchmark/report.md`             | yes       |
| Results of any other label                   | `tmp/ai-benchmark/<label>.json`           | no        |
| What the models wrote, and the judges' notes | `tmp/ai-benchmark/outputs/<label>/`       | no        |

Results hold only identifiers and numbers. A blind comparison needs the outputs of the version it
compares with, so keep `tmp/ai-benchmark/outputs/baseline` until the final run is done.

## Reading a result

- **Every attempt counts.** A corrected answer costs both calls, in money and in time.
- **Cold and warm** costs are worked out from the token counts, so they do not depend on what was
  cached at that moment.
- **One tokenizer**: newer models count more tokens for the same words, so each text is also counted
  with Haiku 5.5. That count is free.
- **Gates** (`apps/api/src/dev/benchmark/gates.ts`) say what may not get worse for each step. "No
  worse" allows the spread between the baseline's own repeats. A step that fails its gate is not
  adopted, however cheap it is. Runs that are missing, unjudged or not compared fail the gate too, so
  measure with `--against`.
- **Failures at the provider** (busy, unreachable, request refused) count as failed runs and are left
  out of tokens, cost and time.
- **Judges** look for what code cannot see. Sonnet 5.6 lists details in a resume or letter that the
  candidate never stated. Opus 5.6 compares the new version with the current one without knowing
  which is which. Read what they list before trusting it.

Prices and the day they were read are in `apps/api/src/dev/benchmark/prices.ts`. The cases are in
`cases/` beside it; none is a real person.
