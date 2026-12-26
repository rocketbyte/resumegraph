## Why

Model calls are about 97% of what a tailoring costs to serve (`docs/unit-economics.md`), and the wait for them is most of the wait in the product. Seven steps call a model. An audit of all seven found that the product pays for things it does not use, runs models that have been replaced, and cannot say exactly what it spends:

- **The models are a generation old.** Haiku 5.5 costs a tenth of Haiku 4.5 and a twentieth of Sonnet 5 per token. In a small probe of the real steps, a tailoring cost $0.057 and took 30 seconds today, against $0.003 and 15 seconds on Haiku 5.5. Six of the seven steps looked as good or nearly so. The writer needs proper testing, because it once added a detail the candidate never gave.
- **Spend is under-reported.** When a response is rejected and asked for again, only the last attempt is counted. A call that fails is not counted at all, and importing a resume records nothing.
- **Some output is paid for and never read.** The gap analysis writes a verdict and copies resume text as proof. No screen, route or later step reads either.
- **The translator can rarely reuse its cache.** The number of strings is written into its output schema, so nearly every request has a different schema.
- **The writer does not stream.** The app can already show a resume as it is written, but the adapter sends one "Generating…" message and then nothing until the end.
- **Prompts and settings are scattered** over four prompt files, the nodes, the adapter and environment variables. There is no one place to read or change them.

## What Changes

- **Measure first.** A repeatable benchmark runs all seven steps on made-up resumes and postings and records tokens, cost, time and quality per step. It runs before anything is optimized and again after, and produces one report with the before, the after and the percentage for each step.
- **One configuration file for every AI step.** It holds each step's prompt, message template, model, effort, reasoning setting, output limit and fallback. Every step reads it through one function. The `CVGS_*_MODEL` environment variables are removed, so nothing else can decide which model runs.
- **The right model for each step, chosen by measurement.** Candidates are compared on the same cases, and the cheapest one that keeps the quality is used.
- **A stronger model only when needed.** If the cheaper model declines a request or its answer fails the honesty checks twice, the last attempt goes to a stronger model.
- **Fewer tokens.** Unread output is no longer requested, repeated instructions are removed, the job description is sent in a compact form, and cache writes that do not pay for themselves are dropped.
- **Faster.** The writer and the cover letter really stream, so the resume appears role by role.
- **Complete accounting.** Every attempt is counted, including rejected and failed ones, with its model and duration.

### Targets

| Measure                                      | Target against the baseline                         |
| -------------------------------------------- | --------------------------------------------------- |
| Cost of a tailoring                          | at least 60% less                                   |
| Input and output tokens of a tailoring       | at least 25% fewer, counted with the same tokenizer |
| Time to the finished resume                  | at least 40% less                                   |
| Time to the first visible part of the resume | under 5 seconds                                     |
| Quality                                      | no worse on any step                                |

Quality wins over every other target. If a target is missed, the report says so and why.

## Non-goals

- **Editing prompts in production without a deploy.** A prompt change goes through review, the benchmark and a deploy. Design D1 says why.
- No change to what the resume, letter, questions or translation contain, or to plans, allowances or prices.
- No other model provider, no replacement of LangChain or LangGraph, no Batch API (someone is always waiting), and no fast mode (it costs more).
- No merging of the job analysis and gap analysis into one call (design D9).
- Assessments, the PDF and the match score are untouched. They call no model.

## Capabilities

### New Capabilities

- `ai-step-config`: the one file that configures every AI step, and how it is read.
- `ai-benchmark`: how AI cost, speed and quality are measured and compared.

### Modified Capabilities

- `tailoring-pipeline`: routing by step, the last attempt on a stronger model, complete accounting, unread output removed.
- `runs-api`: which parts of a request are cached, real streaming, restarting a draft.
- `domain-ports`: effort and reasoning become call options.
- `tailoring-ux`: the resume appears as it is written, and a restarted draft replaces the first.

## Impact

- **Code:** `libs/core` (LLM port, output schemas), `libs/agents` (configuration, prompts, nodes, repair loop), `apps/api` (Anthropic adapter, composition, usage log, two streaming routes, benchmark), `apps/web` (restarted drafts).
- **Adapter owner:** `LlmPort` is still implemented only by `apps/api/src/adapters/anthropic-llm.ts`. This change amends it.
- **Running cost:** expected to fall by the targets above. The probe measured 83–86% less for steps moving from Haiku 4.5 and 94–95% less for steps moving from Sonnet 5. If the writer has to stay on Sonnet 5, moving the rest makes a tailoring about 38% cheaper before any prompt is trimmed.
- **Cost of doing this:** the benchmark calls real models. The estimate is $6–9 in total. The runner stops at $10, and **the owner approves that budget before the first paid run**.
- **Personal data:** the benchmark uses made-up people only, never a real resume. The product sends the same personal data to the same processor as today, and less of it comes back, because resume text is no longer copied into the gap analysis. No new store. Existing retention and deletion apply. No step may use a model that requires 30-day retention (today the Fable, Mythos and Opus 5.6 families), so zero data retention stays possible.
- **Configuration:** `CVGS_WRITER_MODEL`, `CVGS_ANALYST_MODEL`, `CVGS_EXTRACTOR_MODEL` and `CVGS_TRANSLATOR_MODEL` stop having any effect and are removed from `.env.example` and the docs.
- **Documentation:** `docs/ai-efficiency.md` (new report), `docs/unit-economics.md`, `apps/api/README.md`, `CLAUDE.md`.
- **Depends on:** #11, #92, #93 and #100, all applied. `follow-up-keeps-edits` (#179) also edits `runs/write.ts`, so it lands first.
