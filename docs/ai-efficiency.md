# AI cost and speed

What the seven AI steps cost and how long they take, before and after `ai-cost-and-speed` (#180),
why each step runs on the model it does, and what was tried and rejected. Measured on 2026-12-25
and 26 with 12 made-up people, 3 repeats each. Every number and quality measure is in
[`ai-benchmark/report.md`](ai-benchmark/report.md); how to measure again is in
[`ai-benchmark/README.md`](ai-benchmark/README.md).

**The writer and the letter were changed and judged again on 2026-12-26 (`recruiter-ready-resumes`,
#181).** Their latest numbers are in "After #181" and in the report; the rest of this page describes
#180.

## Result

| Target                                        | Wanted             | Measured          | Change | Met    |
| --------------------------------------------- | ------------------ | ----------------- | ------ | ------ |
| Cost of a tailoring, cold cache               | at least 60% less  | $0.0528 → $0.0054 | −90%   | yes    |
| Tokens of a tailoring, counted the same way   | at least 25% fewer | 15,723 → 13,937   | −11%   | **no** |
| Time to the finished resume                   | at least 40% less  | 23.4 s → 10.9 s   | −53%   | yes    |
| Time until the first part of the resume shows | under 5 s          | 14.1 s → 1.4 s    | −90%   | yes    |
| Quality                                       | no worse           | writer: see below |        | **no** |

**The token target is missed: 11% fewer, not 25%.** The gap analysis now reasons for about 530 tokens
before it answers, and the writer is told more, and corrected more often, so that it keeps what the
resume states. Quality comes first. The saving in money comes mainly from the price of the model, not
from shorter prompts.

**The writer misses its gate on one measure**: it kept 92.2% of the stated figures where 93.6% is needed.
Every other measure passes, and read blind it was preferred in 11 of 12 pairs. The owner accepted it as
an exception on 2026-12-26; the gate is unchanged for the next candidate. See "The writer keeps
what the resume states".

## Each step

Cost is with a cold cache; time is the median. All seven run on Haiku 5.5.

| Step                  | Model before | Cost before | After   | Change | Time before | After | Tokens, same tokenizer |
| --------------------- | ------------ | ----------- | ------- | ------ | ----------- | ----- | ---------------------- |
| `job_analyst`         | Haiku 4.5    | $0.0028     | $0.0004 | −84%   | 3.0 s       | 2.1 s | −3%                    |
| `gap_analyst`         | Sonnet 5     | $0.0146     | $0.0008 | −94%   | 6.3 s       | 4.6 s | 0%                     |
| `writer`              | Sonnet 5     | $0.0354     | $0.0041 | −88%   | 14.1 s      | 4.2 s | −16%                   |
| `cover_letter_writer` | Sonnet 5     | $0.0155     | $0.0010 | −93%   | 6.2 s       | 2.7 s | −13%                   |
| `profile_structurer`  | Haiku 4.5    | $0.0066     | $0.0009 | −86%   | 4.2 s       | 2.1 s | −2%                    |
| `profile_merger`      | Sonnet 5     | $0.0057     | $0.0003 | −96%   | 1.1 s       | 0.8 s | −1%                    |
| `resume_translator`   | Haiku 4.5    | $0.0036     | $0.0005 | −86%   | 3.6 s       | 2.5 s | +3%                    |

- **Fewer corrections.** The writer was called 1.19 times per resume, against 1.47 before.
- **The writer needed its fallback** (Sonnet 5) in 2 of 36 runs, both of the longest resume, and that is
  most of its average cost: without one a run costs about $0.0015. The letter needed it once. It is there for the third attempt and
  for refusals. Every step was also run on it by itself, on three hard cases: all 21 answers were
  accepted.
- **The translator grew by 3%**, because the number of strings moved from its schema to its message.
  In return one schema serves everyone, so its cache is reused.

## Quality

| Measure                                       | Before | After | Gate          |
| --------------------------------------------- | ------ | ----- | ------------- |
| Writer: details nobody stated, per resume     | 3.17   | 1.71  | no more       |
| Writer: must-have keywords present            | 77.3%  | 77.2% | within spread |
| Writer: first bullet proves a must-have       | 84.7%  | 100%  | within spread |
| Writer: roles kept                            | 96.1%  | 100%  | within spread |
| Writer: stated figures kept                   | 94.2%  | 92.2% | **missed**    |
| Writer: stated tools and names kept           | 90.7%  | 99.1% | within spread |
| Writer: summary proves the must-haves         | 97.2%  | 95.8% | within spread |
| Writer: headline says more than a title       | 13.9%  | 100%  | within spread |
| Writer: earlier version preferred, read blind | —      | 8%    | at most 60%   |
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

| Measure                    | Before | First version | Final, judged |
| -------------------------- | ------ | ------------- | ------------- |
| Stated figures kept        | 94.2%  | 91.3%         | **92.2%**     |
| Must-have keywords         | 77.3%  | 72.2%         | 77.2%         |
| First bullet proves one    | 84.7%  | 76.4%         | 100%          |
| Summary proves two of them | 97.2%  | 84.7%         | 95.8%         |
| Headline with strengths    | 13.9%  | 47.2%         | 100%          |
| Roles kept                 | 96.1%  | 95.8%         | 100%          |
| Words per bullet           | 13.8   | 12.8          | 13.3          |
| Details nobody stated      | 3.17   | 2.11          | 1.71          |

- **Figures move between runs of the same prompt**: 94.0% in the last trial, 92.2% in the judged run. One
  pass on either side of the line proves little.
- **One of the 36 runs was not judged** for details nobody stated: the spending limit came first.

Known weak spots:

- Bullets are still about 3% shorter than before. Most figures that are lost go with a whole bullet the
  per-role limit cuts, in the resumes with many more bullets than fit.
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

### After #181: what a recruiter would hold against it

Reading the resumes showed faults no measure caught. Three were added, and the writer was tuned on them.

| Measure                                  | Old product | Writer of #180 | Writer of #181, judged |
| ---------------------------------------- | ----------- | -------------- | ---------------------- |
| Limits stated, per resume                | 0.08        | 0.47           | 0                      |
| Skills listed twice, per resume          | 0.08        | 0.42           | 0                      |
| Summary copied from the bullets          | 6.1%        | 15.0%          | 6.2%                   |
| Details nobody stated, per resume        | 3.17        | 1.71           | 1.94                   |
| Must-have keywords                       | 77.3%       | 77.2%          | 78.5%                  |
| Summary proves two must-haves            | 97.2%       | 95.8%          | 93.1%                  |
| Roles kept, with their title             | 96.1%       | 100%           | 95.8%                  |
| **Stated figures kept** (needs 93.6%)    | 94.2%       | 92.2%          | **92.9%, missed**      |
| Preferred to the old product, read blind |             | 11 of 12       | 10 of 12               |
| Cost, cold cache                         | $0.0354     | $0.0041        | $0.0015                |

- **Figures**: they are lost in the three longest resumes, mostly with lines cut to fit the bullets per
  role. Six trials of close versions gave 92.7% to 94.7%. The owner accepted the miss as an exception on
  2026-12-26; the gate is unchanged for the next candidate.
- **Roles kept**: one person's title took a word from their headline. Fixed in code after the run, with
  no model, so the measured number still shows it.
- **The letter passes**: 1.08 invented details against 2.33, at $0.0007 against $0.0155.
- **A true count was refused**: "in two companies" was read as an invented figure, three times in a row,
  and no resume came. The summary may now count the employers it lists.
- **Still seen**: a keyword of the posting tied to work that only implies it ("under GDPR"), "people
  management" as a skill of someone who trains two people, and a headline that names a move for what is
  only a step up.

### After #182: a thin first draft is asked for once more

Code finds roles with room while a figure of the resume is missing, and summaries that skip a proven
must-have, and sends the first draft back once.

| Measure                                  | Old product | #181    | #182, judged     | #182, final code, not judged |
| ---------------------------------------- | ----------- | ------- | ---------------- | ---------------------------- |
| Stated figures kept (needs 93.6%)        | 94.2%       | 92.9%   | 94.0%            | 94.6%                        |
| Summary proves two must-haves            | 97.2%       | 93.1%   | 100%             | 98.6%                        |
| Roles kept, with their title             | 96.1%       | 95.8%   | 100%             | 100%                         |
| Must-have keywords                       | 77.3%       | 78.5%   | 81.7%            | 78.0%                        |
| Details nobody stated, per resume        | 3.17        | 1.94    | 2.00             |                              |
| Summary copied from the bullets          | 6.1%        | 6.2%    | **8.2%, missed** | 6.2%                         |
| Limits stated, per resume                | 0.08        | 0       | 0.08             | 0                            |
| Preferred to the old product, read blind |             | 10/12   | 11/12            |                              |
| Cost, cold cache                         | $0.0354     | $0.0015 | $0.0030          | $0.0031                      |

- **The final code was not judged**, and the owner accepted it so on 2026-12-26. After the judged run two things changed: a second draft keeps its
  summary in other words, and "not yet demonstrated in the resume" is sent back. The judged run had
  written that once and the measure missed it; the measure was widened and every run scored again.
- **An example leaked**: "coach two new cooks" in a correction became "two new staff accountants" in a
  resume. Examples in corrections share no words with what people do.
- **A role lost its employer** once, to its own title. Code gives it back from the record.

## What it cost to find out

**#182 spent $0.73 of the approved $0.82**, $12.40 in all. **#181 spent $1.16 of the approved $1.20**, for six trials and one judged run of the writer and the letter:
$11.68 in all. #180 before it: **$10.52 of the approved $10.60**: $7.88 for the baseline, the candidates and the first two final runs, and
$2.64 for keeping the detail (tuning, judging the writer twice and the letter once). $0.61 of the first
part measured shorter prompts on the old models by mistake. The checks in the browser made about 20
more real calls, a few cents, that the ledger does not count.

The first final run failed the writer's gate; the prompt was changed for the two
reasons in the table, and everything was measured again. Three small fixes came after it, from the review: a job keeps its city
when the resume names it only there, a career profile without jobs no longer hides the resume's roles,
and a failure during streaming. None changes what a model is sent in these cases.

More fixes came after the last judged run, from a second review, and were not measured with a model:
an honest draft is kept when a later attempt fails, a busy model included, so asking for a tidier one cannot lose the resume;
an unused answer is asked for once; and "Phase I", a career record that spells a job another way, or a
title that opens like the posting's no longer cause a correction or a wrong title. On the 1,559 resumes
saved from these runs, the first-person check still finds the same slips.

## Next

- Two weeks after the deploy, compare the `[usage]` logs and quality signals with the weeks before
  (task 7.5). Twelve made-up cases are few.
- `job_analyst` is 18% of the wait. Above 20%, joining it with the gap analysis would deserve its own
  change (design D9).
