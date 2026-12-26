# AI cost and speed

What the seven AI steps cost and how long they take, before and after `ai-cost-and-speed` (#180),
why each step runs on the model it does, and what was tried and rejected. Measured on 2026-12-25
and 26 with 12 made-up people, 3 repeats each. Every number and quality measure is in
[`ai-benchmark/report.md`](ai-benchmark/report.md); how to measure again is in
[`ai-benchmark/README.md`](ai-benchmark/README.md).

## Result

| Target                                        | Wanted             | Measured          | Change | Met            |
| --------------------------------------------- | ------------------ | ----------------- | ------ | -------------- |
| Cost of a tailoring, cold cache               | at least 60% less  | $0.0528 → $0.0028 | −95%   | yes            |
| Tokens of a tailoring, counted the same way   | at least 25% fewer | 15,723 → 13,064   | −17%   | **no**         |
| Time to the finished resume                   | at least 40% less  | 23.4 s → 11.0 s   | −53%   | yes            |
| Time until the first part of the resume shows | under 5 s          | 14.1 s → 1.3 s    | −91%   | yes            |
| Quality                                       | no worse           | writer: see below |        | **not proven** |

**The token target is missed: 17% fewer, not 25%.** The gap analysis now reasons for about 530 tokens
before it answers, and the writer is told more, and corrected more often, so that it keeps what the
resume states. Quality comes first. The saving in money comes mainly from the price of the model, not
from shorter prompts.

**The writer's judged run missed its gate by two small things**: one "I" in 36 resumes, and 93.1% of
figures kept where 93.6% is needed. Both were then corrected and measured again without the judges;
see "The writer keeps what the resume states".

## Each step

Cost is with a cold cache; time is the median. All seven run on Haiku 5.5.

| Step                  | Model before | Cost before | After   | Change | Time before | After | Tokens, same tokenizer |
| --------------------- | ------------ | ----------- | ------- | ------ | ----------- | ----- | ---------------------- |
| `job_analyst`         | Haiku 4.5    | $0.0028     | $0.0004 | −84%   | 3.0 s       | 2.1 s | −3%                    |
| `gap_analyst`         | Sonnet 5     | $0.0146     | $0.0008 | −94%   | 6.3 s       | 4.6 s | 0%                     |
| `writer`              | Sonnet 5     | $0.0354     | $0.0015 | −96%   | 14.1 s      | 4.3 s | −25%                   |
| `cover_letter_writer` | Sonnet 5     | $0.0155     | $0.0010 | −93%   | 6.2 s       | 2.7 s | −13%                   |
| `profile_structurer`  | Haiku 4.5    | $0.0066     | $0.0009 | −86%   | 4.2 s       | 2.1 s | −2%                    |
| `profile_merger`      | Sonnet 5     | $0.0057     | $0.0003 | −96%   | 1.1 s       | 0.8 s | −1%                    |
| `resume_translator`   | Haiku 4.5    | $0.0036     | $0.0005 | −86%   | 3.6 s       | 2.5 s | +3%                    |

- **Fewer corrections.** The writer was called 1.14 times per resume, against 1.47 before.
- **The writer needed no fallback** (Sonnet 5) in the final run; the letter did. It is there for the third attempt and
  for refusals. Every step was also run on it by itself, on three hard cases: all 21 answers were
  accepted.
- **The translator grew by 3%**, because the number of strings moved from its schema to its message.
  In return one schema serves everyone, so its cache is reused.

## Quality

| Measure                                       | Before | After | Gate          |
| --------------------------------------------- | ------ | ----- | ------------- |
| Writer: details nobody stated, per resume     | 3.17   | 1.64  | no more       |
| Writer: must-have keywords present            | 77.3%  | 76.7% | within spread |
| Writer: first bullet proves a must-have       | 84.7%  | 100%  | within spread |
| Writer: roles kept                            | 96.1%  | 100%  | within spread |
| Writer: stated figures kept                   | 94.2%  | 93.1% | within spread |
| Writer: stated tools and names kept           | 90.7%  | 98.7% | within spread |
| Writer: earlier version preferred, read blind | —      | 17%   | at most 60%   |
| Letter: details nobody stated                 | 2.33   | 0.81  | no more       |
| Letter: runs that failed                      | 8.3%   | 0%    | no more       |
| Letter: earlier version preferred, read blind | —      | 25%   | at most 60%   |
| Gap analysis: agrees with the labels          | 88.1%  | 92.3% | no less       |
| Gap analysis: "strong" given wrongly, per run | 0.44   | 0.31  | no more       |
| Structurer: facts copied exactly              | 98.7%  | 100%  | all           |

"Within spread" allows the difference between the baseline's own three repeats: 0.6 points for
figures, 2.8 for keywords, 6.9 for tools and 12.5 for the first bullet. Keywords now count the
certifications section too, for both versions.

### The writer keeps what the resume states

The first version of this change passed every gate and still wrote thinner bullets: nothing measured
what a bullet leaves out. `figures_kept` and `terms_kept` now do, and every version was scored again.
"Length" is reported and has no gate, because the earlier writer reached it partly by padding
("handling transactions accurately").

| Measure                 | Before | First version | Judged run | Final code, 1st pass | Final code, 2nd pass |
| ----------------------- | ------ | ------------- | ---------- | -------------------- | -------------------- |
| Stated figures kept     | 94.2%  | 91.3%         | 93.1%      | 93.9%                | 93.8%                |
| Must-have keywords      | 77.3%  | 72.2%         | 76.7%      | 74.6%                | 77.5%                |
| First bullet proves one | 84.7%  | 76.4%         | 100%       | 100%                 | 100%                 |
| Roles kept              | 96.1%  | 95.8%         | 100%       | 100%                 | 100%                 |
| First-person words      | 0      | 0             | 1          | 0                    | 0                    |
| Words per bullet        | 13.8   | 12.8          | 13.0       | 13.1                 | 13.0                 |
| Details nobody stated   | 3.17   | 2.11          | 1.64       | not judged           | not judged           |

- **After the judged run only the corrections changed**: what the writer is told when it is sent back,
  and that it may be sent back twice for a dropped role, an unused answer or an "I".
- **Figures sit on the line** (93.6%). The second pass stopped at 35 of 36 runs, at the spending limit;
  it is averaged per person here, because the missing run is of the hardest resume.
- In the first pass 2 of 36 resumes went on to the fallback, which made the average $0.0037; in the
  second none did ($0.0015).

Known weak spots:

- Bullets are still about 6% shorter than before. Most figures that are lost go with a whole bullet the
  per-role limit cuts.
- Keywords cannot reach 100% honestly: some postings ask for things the person never did.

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

**$9.90 of the approved $10**: $7.88 for the baseline, the candidates and the first two final runs, and
$2.02 for keeping the detail (tuning, and judging the writer and the letter again). $0.61 of the first
part measured shorter prompts on the old models by mistake. The checks in the browser made about 20
more real calls, a few cents, that the ledger does not count.

The first final run failed the writer's gate; the prompt was changed for the two
reasons in the table, and everything was measured again. Three small fixes came after it, from the review: a job keeps its city
when the resume names it only there, a career profile without jobs no longer hides the resume's roles,
and a failure during streaming. None changes what a model is sent in these cases.

## Next

- The owner reads six before/after pairs (task 6.5).
- Judge the final code once more, about $0.50, if a budget for it is approved.
- Two weeks after the deploy, compare the `[usage]` logs and quality signals with the weeks before
  (task 7.5). Twelve made-up cases are few.
- `job_analyst` is 18% of the wait. Above 20%, joining it with the gap analysis would deserve its own
  change (design D9).
