# AI cost and speed

What the seven AI steps cost and how long they take, before and after `ai-cost-and-speed` (#180),
why each step runs on the model it does, and what was tried and rejected. Measured on 2026-12-25
with 12 made-up people, 3 repeats each. Every number and quality measure is in
[`ai-benchmark/report.md`](ai-benchmark/report.md); how to measure again is in
[`ai-benchmark/README.md`](ai-benchmark/README.md).

## Result

| Target                                        | Wanted             | Measured          | Change | Met    |
| --------------------------------------------- | ------------------ | ----------------- | ------ | ------ |
| Cost of a tailoring, cold cache               | at least 60% less  | $0.0528 → $0.0027 | −95%   | yes    |
| Tokens of a tailoring, counted the same way   | at least 25% fewer | 15,723 → 12,276   | −22%   | **no** |
| Time to the finished resume                   | at least 40% less  | 23.4 s → 11.3 s   | −52%   | yes    |
| Time until the first part of the resume shows | under 5 s          | 14.1 s → 1.4 s    | −90%   | yes    |
| Quality                                       | no worse           | every gate passed |        | yes    |

**The token target is missed: 22% fewer, not 25%.** The words sent and received are 25% fewer, but the
gap analysis now reasons for about 530 tokens before it answers, and those are billed. Without that
reasoning it was cheaper still and failed its quality gate, and quality comes first. The writer is 58%
of the tokens left; most of them are the resume rules, which are cached. The saving in money comes
mainly from the price of the model, not from shorter prompts.

## Each step

Cost is with a cold cache; time is the median. All seven run on Haiku 5.5.

| Step                  | Model before | Cost before | After   | Change | Time before | After | Tokens, same tokenizer |
| --------------------- | ------------ | ----------- | ------- | ------ | ----------- | ----- | ---------------------- |
| `job_analyst`         | Haiku 4.5    | $0.0028     | $0.0004 | −84%   | 3.0 s       | 2.1 s | −3%                    |
| `gap_analyst`         | Sonnet 5     | $0.0146     | $0.0008 | −94%   | 6.3 s       | 4.6 s | 0%                     |
| `writer`              | Sonnet 5     | $0.0354     | $0.0014 | −96%   | 14.1 s      | 4.6 s | −32%                   |
| `cover_letter_writer` | Sonnet 5     | $0.0155     | $0.0007 | −96%   | 6.2 s       | 2.6 s | −13%                   |
| `profile_structurer`  | Haiku 4.5    | $0.0066     | $0.0009 | −86%   | 4.2 s       | 2.1 s | −2%                    |
| `profile_merger`      | Sonnet 5     | $0.0057     | $0.0003 | −96%   | 1.1 s       | 0.8 s | −1%                    |
| `resume_translator`   | Haiku 4.5    | $0.0036     | $0.0005 | −86%   | 3.6 s       | 2.5 s | +3%                    |

- **Fewer corrections.** The writer's first draft was rejected in 4 of 36 runs, against 17 before.
- **No step needed its fallback** (Sonnet 5) in the final run. It is there for the third attempt and
  for refusals. Every step was also run on it by itself, on three hard cases: all 21 answers were
  accepted.
- **The translator grew by 3%**, because the number of strings moved from its schema to its message.
  In return one schema serves everyone, so its cache is reused.

## Quality

| Measure                                       | Before | After | Gate          |
| --------------------------------------------- | ------ | ----- | ------------- |
| Writer: details nobody stated, per resume     | 3.17   | 2.11  | no more       |
| Writer: must-have keywords present            | 73.1%  | 70.9% | within spread |
| Writer: first bullet proves a must-have       | 84.7%  | 76.4% | within spread |
| Writer: roles kept                            | 96.1%  | 95.8% | within spread |
| Writer: earlier version preferred, read blind | —      | 33%   | at most 60%   |
| Letter: details nobody stated                 | 2.33   | 1.08  | no more       |
| Letter: runs that failed                      | 8.3%   | 0%    | no more       |
| Letter: earlier version preferred, read blind | —      | 17%   | at most 60%   |
| Gap analysis: agrees with the labels          | 88.1%  | 92.3% | no less       |
| Gap analysis: "strong" given wrongly, per run | 0.44   | 0.31  | no more       |
| Structurer: facts copied exactly              | 98.7%  | 100%  | all           |

"Within spread" allows the difference between the baseline's own three repeats: 2.9 points for
keywords and 12.5 for the first bullet. **Those two did go down**, and are what to watch in production
(`cvgs.*` signals on the writer's trace).

Known weak spots:

- About a third of the remaining "details nobody stated" are the headline taking the target job's
  title. The resume rules ask for that, before and after. Most others are small stretches: "under GDPR"
  on work the posting calls GDPR, or a tool named one job too early.
- The oldest or least relevant role is still dropped now and then, about as often as before.

## What was tried and rejected

| Step          | Candidate                                    | Why not                                                                                    |
| ------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `gap_analyst` | Haiku 5.5, no reasoning, without the verdict | 84.4% agreement against 88.1%                                                              |
| `gap_analyst` | the same, without the quoted proof           | 82.7%                                                                                      |
| `gap_analyst` | the same, with clearer definitions           | 86.0%                                                                                      |
| `gap_analyst` | the same, with a 12-word quote               | 81.8%                                                                                      |
| `gap_analyst` | Sonnet 5 with the shorter output             | 87.6%, and 15 times the cost                                                               |
| `writer`      | Haiku 5.5 reasoning at `low`                 | 14 s, and nothing to show for the first 12 s                                               |
| `writer`      | Haiku 5.5 with the first tuned prompt        | 3.22 invented details against 3.17: it copied the candidate's own city onto their jobs     |
| `writer`      | the first final run                          | one "me" in 36 resumes; it also left out answers not tied to one role (videos, a language) |
| any           | Sonnet 5.6, or higher effort                 | the probe in the design: dearer or slower than what was in use                             |
| any           | Opus                                         | price, and it requires 30 days of retention at the provider                                |

The gap analysis is the one step that reasons, at `low` effort. That costs less than the quoted proof
it replaced.

## What it cost to find out

**$7.88 of the approved $10**: $2.62 for the baseline, $1.10 and $1.09 for the two final runs, and
$3.07 for candidates and the fallback. $0.61 of that measured shorter prompts on the old models by
mistake. The checks in the browser made about 20 more real calls, a few cents, that the ledger does
not count.

The final run was made twice. The first failed the writer's gate; the prompt was changed for the two
reasons in the table, and everything was measured again. Three small fixes came after it, from the review: a job keeps its city
when the resume names it only there, a career profile without jobs no longer hides the resume's roles,
and a failure during streaming. None changes what a model is sent in these cases.

## Next

- The owner reads six before/after pairs (task 6.5).
- Two weeks after the deploy, compare the `[usage]` logs and quality signals with the weeks before
  (task 7.5). Twelve made-up cases are few.
- `job_analyst` is 18% of the wait. Above 20%, joining it with the gap analysis would deserve its own
  change (design D9).
