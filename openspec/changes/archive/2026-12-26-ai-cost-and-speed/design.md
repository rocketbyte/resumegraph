## Context

Audited on 2026-12-25 from the code on `main`, Anthropic's current documentation, and a small probe that ran the real steps ($0.71, made-up resumes). The probe is **three candidates with one or two runs each: a direction, not a verdict**. The benchmark in this change repeats it properly.

### The seven steps today

| Step                  | Used by                                    | Model     | Prompt + schema tokens | Notes                                            |
| --------------------- | ------------------------------------------ | --------- | ---------------------: | ------------------------------------------------ |
| `job_analyst`         | every tailoring, letter from a posting     | Haiku 4.5 |                  1,334 | under Haiku 4.5's 4,096 minimum, so never cached |
| `gap_analyst`         | every tailoring                            | Sonnet 5  |                  1,681 | writes two fields nobody reads                   |
| `writer`              | every tailoring, every follow-up           | Sonnet 5  |                  5,004 | 60% of a tailoring's cost                        |
| `cover_letter_writer` | each letter                                | Sonnet 5  |                  1,888 | sends the whole job spec as JSON                 |
| `profile_structurer`  | import, career profile upload              | Haiku 4.5 |                  3,110 | import does not log its usage                    |
| `profile_merger`      | only what the matching rules cannot settle | Sonnet 5  |                  1,096 | rare                                             |
| `resume_translator`   | each translation                           | Haiku 4.5 |           not measured | the schema changes with the number of strings    |

Token counts are from `shared-prompt-cache` (#93), measured on each step's current model. The prompts have changed since, so the baseline recounts them.

`docs/unit-economics.md` had measured a tailoring of a long resume at $0.147 with a cold cache and $0.109 warm, assuming Sonnet 5 at $3/$15 per million tokens. The confirmed price is $2/$10, so that resume is nearer $0.10. The probe's average is lower because its resumes are shorter.

### What the probe measured

Averages of a mid-level engineer, a long accounting resume and a Spanish security resume, on the unchanged prompts and schemas. Costs are with a cold cache at the prices below.

| Step                     | Today     |      Input |    Output |        Cost |       Time | Haiku 5.5, reasoning off: cost |       Time | Cost change |
| ------------------------ | --------- | ---------: | --------: | ----------: | ---------: | -----------------------------: | ---------: | ----------: |
| `job_analyst`            | Haiku 4.5 |      1,560 |       462 |     $0.0039 |      7.1 s |                        $0.0007 |      4.0 s |        −83% |
| `gap_analyst`            | Sonnet 5  |      3,561 |     1,102 |     $0.0199 |      9.3 s |                        $0.0011 |      5.4 s |        −95% |
| `writer`                 | Sonnet 5  |      7,281 |     1,536 |     $0.0336 |     13.9 s |                        $0.0017 |      5.7 s |        −95% |
| **A tailoring**          |           | **12,402** | **3,100** | **$0.0574** | **30.3 s** |                    **$0.0034** | **15.1 s** |    **−94%** |
| `cover_letter_writer`    | Sonnet 5  |      3,737 |       686 |     $0.0162 |      7.2 s |                        $0.0009 |      3.8 s |        −94% |
| `profile_structurer`     | Haiku 4.5 |      3,586 |       701 |     $0.0071 |     19.3 s |                        $0.0010 |      5.3 s |        −85% |
| `resume_translator`      | Haiku 4.5 |        724 |       423 |     $0.0028 |      4.5 s |                        $0.0004 |      3.1 s |        −86% |
| `profile_merger` (1 run) | Sonnet 5  |      2,032 |       404 |     $0.0091 |      4.0 s |                        $0.0005 |      3.2 s |        −95% |

What it showed:

- **Changing the model cuts cost, not tokens.** The same tailoring used 12,864 input and 3,544 output tokens on Haiku 5.5, slightly more than today. Fewer tokens has to come from D6.
- **Reasoning did not pay.** On Haiku 5.5 it raised the gap analysis from 1,262 output tokens to 2,425 (`low`) and 4,520 (`high`), took two to three times as long, and agreed with the labels no better. The writer at `high` took 48 seconds and needed two corrections on one of the three resumes.
- **Sonnet 5.6 is not a saving here.** At `low` the writer cost $0.072 and took 23 seconds, about twice today's cost and nearly twice the time. It always reasons, and two of its three resumes needed a correction.
- **Extraction and transcription held.** Haiku 5.5 found every labelled requirement, copied all 49 bullets word for word, kept every number in translation, and made the same merge decisions.
- **The gap analysis was close, not equal:** 45 of 48 labels against 47 of 48 for Sonnet 5, and no wrong "strong" from either.
- **The writer is not settled.** The code checks passed for both models. Read by hand, one Haiku resume added "checking reconciliations and journal entries before sign-off", which the candidate never said. Another wrote "my services". Its keyword coverage was also lower on the accounting resume (36% against 55–64%). **The product's checks catch invented numbers, employers and dates, but not an invented detail in words**, so the benchmark must look for that.
- **The resume schema is near a limit.** With reasoning on, Haiku 5.5 rejected the structurer's schema: "The compiled grammar is too large".
- **Large output limits need streaming.** The SDK refuses a non-streaming call with a limit of 32,000 tokens.

### Prices (per million tokens, read 2026-12-25)

| Model                     | Input | Output | Cache read | Smallest cached prompt | Reasoning                                    |
| ------------------------- | ----: | -----: | ---------: | ---------------------: | -------------------------------------------- |
| Haiku 4.5                 | $1.00 |  $5.00 |      $0.10 |                  4,096 | off unless asked                             |
| Haiku 5.5 (prompt ≤ 100k) | $0.10 |  $0.50 |      $0.01 |                    512 | on by default, can be off at `high` or below |
| Sonnet 5                  | $2.00 | $10.00 |      $0.20 |                  1,024 | on by default, can be off                    |
| Sonnet 5.6                | $2.00 | $10.00 |      $0.10 |                    512 | always on, effort controls it                |

A 5-minute cache write costs 1.25× input. Haiku 5.5 counts about 30% more tokens than Haiku 4.5 for the same text. Sonnet 5 uses the newer tokenizer already.

## Goals / Non-Goals

**Goals:** know what every step costs; reach the proposal's targets without losing quality; one file to read and change every prompt and setting.

**Non-Goals:** as in the proposal.

## Decisions

### D1. One configuration file, in the repository

`libs/agents/src/lib/ai-steps.ts` exports one typed object with an entry per step:

```ts
writer: {
  model: 'claude-…',
  effort: undefined,           // set only when the step reasons
  thinking: 'off',             // 'off' | 'adaptive'
  maxTokens: 16_000,
  fallback: { model: 'claude-…', thinking: 'off' },
  cacheInput: false,           // see D6
  guide: ['skills-keywords', …], // rules added from the knowledge base
  system: `You are an expert resume writer…`,
  message: ({ resume, role, audit, answers }) => [ … ],
},
```

- `aiStep(name)` is the only way to read it. It returns the entry with the final system prompt, built once when the module loads, so prompts stay byte-stable and cost nothing to read.
- The file also holds the wording of the correction messages the repair loop sends.
- It contains text and settings only. Code that prepares data (projections, attribution, checks) stays in the steps and passes finished strings to `message`.
- Zod validates the object at load, and TypeScript requires an entry for every step name. A missing prompt or a setting the model rejects, such as `thinking: 'off'` on Sonnet 5.6, fails the build's tests, not a customer's request.
- Steps receive the configuration through `PipelineDeps`, replacing `ModelRouting`. The benchmark injects candidates the same way.

**Two things stay where they are, and the file points to them.** The resume rules stay in `knowledge-base.ts`, because the app and tests also read them. Field descriptions stay on the Zod schemas, because Zod is the single source of truth. So that everything can still be read in one place, `pnpm nx run api:ai-prompts` prints exactly what each step sends: prompt, rules, schema and settings. It is free and calls no model.

**Why not Firestore or Remote Config, editable live?** A prompt here is a product rule: it is what stops the product inventing experience. Live editing would skip review and the benchmark, add a read to every call, change the cached prefix at random moments, and let one bad save break every user. Editing the file and deploying takes one pull request. If live editing is wanted later, `aiStep` is the single place to add it.

**Why drop the environment variables?** They would be a second place that decides the model. A forgotten `CVGS_WRITER_MODEL` would silently cancel this change; the homelab's `.env` pins three of them today. Rolling back is a one-line edit.

### D2. Measure with the product's own code

`apps/api/src/dev/ai-benchmark.ts`, run with `pnpm nx run api:ai-benchmark`, drives the real steps through the real adapter, with a recording wrapper around `LlmPort`. It runs on the homelab, never in CI.

- **Cases:** 12 made-up tailorings covering engineering, accounting, sales, nursing and a career change; short, typical and long (about 1,400 words) resumes; one Spanish resume; thin and vague postings; a security engineer and a lab scientist, whose text may trigger a safety refusal; and answers tied to one role, several roles and none. Each case also carries its expected requirements, evidence levels, structured resume and merge plan. The other steps reuse the same people.
- **Repeats:** 3 per case for the baseline and the final run. Candidates get 1 pass, and those still in contention get 3.
- **Recorded per attempt:** step, model, settings, the four token counts by billing type, time to first token, total time, stop reason, and whether it was rejected and why.
- **Cold and warm:** each step is priced both ways from its token counts, so the comparison does not depend on what happened to be cached.
- **Two token columns:** billed tokens, and tokens of the same text counted by one tokenizer (`count_tokens` with Haiku 5.5, free). Without the second, moving from Haiku 4.5 would show about 30% more tokens for identical text.
- **Invented details:** a judge model compares each sentence of a resume or letter with what the candidate said and lists anything unsupported. The owner checks what it lists. The probe shows the code checks cannot do this alone.
- **Spending limit:** the runner prices each call as it returns and refuses to start one that could pass the limit. `--dry-run` prints the estimate.
- **Output:** numbers only in `docs/ai-benchmark/{baseline,final}.json`. Generated text stays in a git-ignored folder.

Settled while building it:

- **Every step gets the labelled input, not the previous step's output.** The writer receives the expected job spec and gap report, so a change to one step cannot move the figures of the next.
- **Two judges.** Sonnet 5.6 looks for invented details in every run. Opus 5.6 makes the blind comparison, once per case, on the first repeat. With Opus 5.6 doing both on every repeat, the judging cost more than some of the steps. Neither is a candidate for a step. Both run at `low` effort, because neither can turn reasoning off.
- **The limit counts every run so far**, in a git-ignored ledger, so $10 covers the baseline, the candidates and the final run together. Each call first sets aside the most it could cost, which also holds for calls running at the same time.
- **Results are saved after every run**, marked incomplete until everything is measured and judged. The same command goes on from there, so nothing is paid twice.
- **A gate that was not checked is not passed.** Missing, unjudged or uncompared runs fail it. Calls the provider did not answer count as failed runs, but are left out of cost and time instead of counting as free.
- **The report is generated** into `docs/ai-benchmark/report.md`. `docs/ai-efficiency.md` (task 7.2) adds what numbers cannot say: which candidates were rejected and why.
- **Dry-run estimate, 2026-12-25:** baseline $4.15, one pass of every step on Haiku 5.5 $1.94, final run $2.93 on Haiku 5.5 or $5.59 on today's models. The estimates are high on purpose, but further candidate passes may not fit in $10.

**Order matters.** The accounting fix (D3) and the benchmark land first, because neither changes what a model sees. The baseline then runs on today's prompts and models, and only after that does anything else change.

### D3. Count every attempt

`callWithRepair` sums usage over all attempts and returns it with the attempt count and the model of each. `ValidationError`, `LlmIncompleteOutputError` and the exhausted errors carry the usage spent so far, so a failed step is logged too. `logUsage` gains model, attempts, duration and outcome, and `/runs/import` calls it. All values are scalars; no text is logged.

Not every failure is one of those errors: the connection can drop on the second attempt. The usage of a failed step is therefore kept beside the error, whatever its type, and read with `usageOfFailure(error)`.

### D4. Choosing models

| Step                                                                       | Work                       | First candidate                               | Compared with                     |
| -------------------------------------------------------------------------- | -------------------------- | --------------------------------------------- | --------------------------------- |
| `job_analyst`, `profile_structurer`, `resume_translator`, `profile_merger` | extraction and matching    | Haiku 5.5, reasoning off                      | today's model                     |
| `gap_analyst`                                                              | judgement                  | Haiku 5.5, reasoning off                      | Haiku 5.5 `low`, Sonnet 5 (today) |
| `writer`                                                                   | writing under strict rules | Haiku 5.5, reasoning off, prompt tuned for it | Haiku 5.5 `low`, Sonnet 5 (today) |
| `cover_letter_writer`                                                      | writing                    | Haiku 5.5, reasoning off                      | Haiku 5.5 `low`, Sonnet 5 (today) |

Every fallback is Sonnet 5 with reasoning off. The probe ruled out Sonnet 5.6 and the higher effort levels. Opus is excluded on price, and because Opus 5.6 requires 30-day retention.

The writer's prompt may be adjusted for Haiku 5.5 against the faults the probe found: added detail, first person and missing keywords. If it still fails its gate, **the writer stays on Sonnet 5 and the other steps move**. On the probe's numbers that alone makes a tailoring 38% cheaper, before D6.

**Rule:** take the cheapest candidate that passes the step's gate. If two cost within 10% of each other, take the faster.

| Step                  | Quality gate                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| all                   | no unsupported claim passes the code checks; no more failed calls than the baseline                                                   |
| `job_analyst`         | expected requirements and must-have marks found, at the baseline's rate or better                                                     |
| `gap_analyst`         | evidence levels agree with the labels at the baseline's rate or better, and "strong" is not given wrongly more often                  |
| `writer`              | no more invented details than the baseline; honesty checks, `qualitySignals` and answer placement no worse; blind comparison not lost |
| `cover_letter_writer` | no more invented details; figures check no worse; blind comparison not lost                                                           |
| `profile_structurer`  | every employer, title, date and bullet reproduced exactly                                                                             |
| `profile_merger`      | expected plan                                                                                                                         |
| `resume_translator`   | right number of strings; names, numbers and technologies unchanged; blind comparison not lost                                         |

"No worse" means within the spread between the baseline's own repeats. The blind comparison shows a judge model (Opus 5.6, on made-up data only) both versions in random order. It is lost when the current version is preferred in more than 60% of the cases that have a winner. The owner also reads six before/after pairs before the writer's model changes.

**The writer's gate also measures detail.** The first final run passed every rule while its bullets were 7% shorter, for 11 of the 12 people: nothing measured length or lost detail. Two measures were added to the gate, each "no worse", and one to the report:

- `figures_kept`, the share of the figures in the candidate's jobs and placed answers that the new resume still states;
- `terms_kept`, the share of the case's labelled tools and names that it still mentions;
- `words_per_bullet`, the average length of a bullet, reported without a gate. Some of the baseline's extra words were padding nobody stated ("handling transactions accurately"), and a rule on length would ask for it back.

Scored this way, the first final run fails: it kept 91.3% of the figures against 94.2%. The baseline and the first final run were scored again from their saved outputs, so all versions have the same measures.

**What wording could not settle is settled in code** (`resume-quality.ts`, applied in the writer):

- `leadWithProof` moves the first bullet that names a must-have to the top of its role. Asking for it in the prompt made the score worse.
- `keepTitles` restores each role's title as the resume states it.
- A dropped role, an unused answer or a first-person word is sent back, on the first two attempts only, so it never fails a run: a resume without an old internship is still worth having. The correction asks for every other bullet word for word, because a second answer written afresh lost figures.
- `ownHeadline` replaces a posting's title at the start of the headline when the candidate never held it.

**The top of the resume is measured by itself.** `summary_proof` (the summary names two proven must-haves) and `headline_strengths` (the headline says more than a title) are in the writer's gate: keywords were counted over the whole resume, so a weak summary passed.

**The writer was adopted as an exception.** Its final judged run missed one measure of the gate, 92.2% of stated figures kept where 93.6% is needed. The owner accepted that on 2026-12-26: it passes every other measure and was preferred in 11 of 12 blind pairs. The gate stays as it is for the next candidate.

**The headline is the candidate's own title**, then the strengths this job asks for (knowledge base `2026.4`). The rule used to be "mirrors the job title", and about a third of the details the judge listed were a title nobody had held. Cover letters read the same group of rules, so they are measured again too.

### D5. The last attempt goes to a stronger model

Today a rejected answer is retried up to twice on the same model. The bound stays at three attempts, but the third uses the step's `fallback`. A refusal goes straight to the fallback once, because the same model usually refuses again and Haiku 5.5 has no server-side fallback. A response cut off at the output limit is still never repeated.

This makes a cheap first model safer: the product's own checks decide when it was not enough. They do not see an invented detail in words, so this does not replace the writer's gate. Anthropic reports the same pattern, with failures re-run at a higher setting, at a little over half the cost of running everything high. The baseline and final reports show how often it happens. If the writer reaches its fallback in more than 10% of cases, that candidate fails on cost and time (`gates.ts`).

Sonnet 5.6 can also stop with `schema_enforcement_failed`. That response is discarded and counts as a rejected attempt.

### D6. Fewer tokens

| Change                                                                                       | Step                        | Expected effect                                                  |
| -------------------------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------- |
| Stop asking for `verdict` and `resume_proof`                                                 | gap analyst                 | less output, the expensive kind                                  |
| Ask for `roles` only when there is no career profile                                         | gap analyst                 | less output on those runs; the profile already wins when present |
| Put the string count in the message, not the schema                                          | translator                  | one schema for everyone, so it is cached and compiled once       |
| Send requirements as short lines instead of JSON                                             | gap analyst, writer, letter | less input                                                       |
| Remove instructions stated twice (in the prompt and the rules, or the prompt and the schema) | writer, letter, structurer  | less input                                                       |
| Cache the last block only where it pays                                                      | all                         | see below                                                        |

**`resume_proof` may be helping the model grade.** Quoting evidence first can improve judgement. It is therefore tested by itself. If accuracy drops, a quote of at most 12 words is tried, then the field is kept. Stored reports keep both fields as optional, so old runs still open.

**Settled by measuring** (12 cases, figures in `docs/ai-efficiency.md`):

- **The gap analysis needed a little reasoning, not a quote.** Without `resume_proof`, with a 12-word quote, or with clearer definitions, Haiku 5.5 stayed under the baseline's agreement. Without the quote and with `low` effort reasoning it passed. The reasoning costs less than the quotes did. The probe's "reasoning did not pay" was measured on the longer schema.
- **The reductions were measured on Haiku 5.5**, the model that runs them, because a prompt that suits one model says little about another. One run by mistake also measured five shorter prompts on the old models.
- **Rules stated in both the knowledge base and `@resumekit/schema` descriptions stay twice.** The schema is an external package this repository does not edit.

- **The token target was missed: 22% fewer, not 25%.** The gap analysis's reasoning is what puts it out of reach, and its quality needs it. The report counts reasoning as billed, because the provider does not show it.

**Three faults the benchmark found in code, fixed there and not with more prompt:**

- `resume-quality.ts` read "one of the duties" as the figure 1, so an honest letter could be rejected three times. "One" now counts only when it measures something.
- The writer copied the candidate's own city onto jobs that name no place. `groundLocations` removes a job location that is only the contact's.
- An answer "not tied to one role" was often left out and then reported as missing. The message now names those answers and says they go in the summary or skills.

The summary rule in the knowledge base (version `2026.3`) now asks for years of experience only when the resume states them.

**Cache writes.** The system block stays cached for everyone. Marking the end of the request costs 25% extra on the resume and posting every time, and pays only if a correction follows. That breaks even at roughly one correction in four calls. The same sum applies to the resume's own mark, which pays only when the same resume is used again within five minutes. `cacheInput` is set per step from the measured rates. The cache lifetime stays at 5 minutes.

Considered and dropped: removing the `[rule-id]` tags from the rules (about 150 cached tokens, and a spec relies on them); not asking the writer for the name and contact details when the profile has them (about 100 tokens, for a second schema to maintain).

### D7. Real streaming

The adapter uses the streaming API when `stream` is set, forwards text as it arrives, and validates the complete message exactly as now. The app already parses partial JSON and shows only finished strings (`streamedResume.ts`), so no new screen is needed. Bullets may arrive a role at a time, because the API can send a list of strings in one piece.

- The adapter can already read the answer as a stream. For now it does so only when asked to time the first token (`timeFirstToken`), which only the benchmark does. The request is otherwise the same.
- **LangChain reports a streamed answer's stop reason as `finish_reason`, not `stop_reason`.** Reading only the second hid refusals and answers cut off at the limit. The adapter reads both.
- Text is grouped into about ten events a second to avoid one network write per token.
- **A rejected draft must not stay on screen.** When a second attempt starts, the stream sends `restart` and the app clears the draft. Without it, two JSON documents would run together.
- A draft can briefly show text the checks then reject. It is on the "writing" screen, cannot be edited or downloaded there, and only the checked result is stored.

### D8. Reasoning and effort are always stated

The rule in `CLAUDE.md` that a model's default never decides reasoning stays. `LlmCallOptions` gains `thinking` and `effort`; the adapter sends both explicitly. Reasoning tokens count toward `maxTokens`, so each step's limit is set to at least twice its longest measured output. A step whose limit is too large for an ordinary request must stream.

The installed LangChain (1.6.9) passes `effort` through and knows Haiku 5.5, but not that Sonnet 5.6 rejects disabled reasoning. The adapter therefore never sends `disabled` to a model configured as `adaptive`, and the configuration check in D1 catches the wrong pairing.

### D9. The two analysis calls stay separate

Merging them would save a round trip and some repeated input. But `job_analyst` also serves letters written from a posting, its result is stored by itself, and one larger call is harder to check and costs more to repeat. With Haiku 5.5 the first call should be short. If the final report shows it above 20% of the wait, merging deserves its own change.

## Risks / Trade-offs

- **The cheaper model writes worse resumes** → the gate, the owner's reading of six pairs, and a one-line rollback.
- **The writer invents a detail no check sees** → measured before the switch (D2). If the cheaper model does it more than today's, it is not used.
- **The provider rejects a schema as too large** → seen on the structurer with reasoning on. It runs with reasoning off, and the benchmark runs every step and fallback before a switch.
- **Twelve cases are few.** Anthropic suggests about 50 for a final switch → 3 repeats, and the same checks run in production on every resume and are already recorded on the trace. Compare the first two weeks with the weeks before.
- **Safety refusals on honest resumes** → two cases test it, and D5 handles it.
- **Prices change** → the price table lives in one file with the date it was read.
- **A prompt edit silently raises cost** → `ai-prompts` prints the size, and `CLAUDE.md` asks for a benchmark run when a prompt, model or setting changes.

## Migration Plan

The stages were built in this order, each measured before the next. They were planned as separate pull requests, but the builder delivers one branch per change, so they arrive together. Reverting one step's model is still a one-line edit in `ai-steps.ts`:

1. Accounting and benchmark, then the baseline run.
2. The configuration file, with today's prompts, models and settings moved in unchanged. A temporary comparison proves that every request is byte-identical.
3. Streaming and restart.
4. Token reductions, each measured by itself.
5. Models, effort and fallbacks, a step at a time.
6. Final run, report and documentation.

Old runs need no migration. `follow-up-keeps-edits` (#179) lands before stage 3, because both edit `runs/write.ts`.

## Open Questions

- Whether the writer can leave Sonnet. The benchmark's gate says yes (`docs/ai-efficiency.md`). The owner still reads six before/after pairs (task 6.5) before relying on it.
