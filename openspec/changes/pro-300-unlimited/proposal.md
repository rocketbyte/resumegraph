# pro-300-unlimited

## Why

Pro's limits were set when a tailored resume cost about 11 cents to make. Since `ai-cost-and-speed`
(#180) it costs under one cent, so the limits no longer protect the margin, and they hurt the sale:

- **Competitors at our price say "unlimited".** Rezi ($29 a month) and Huntr ($40) advertise
  unlimited AI on their paid plans. Next to them, "100 matched resumes" reads as less, although
  few people would ever need more.
- **Cover letters use up resumes.** Pro sells "100 matched resumes _or_ cover letters". Someone who
  sends both with each application gets 50.
- **Pay as you go starts high.** $0.70 a resume was set for the old cost.
- **A credit does not deliver what it says.** The page sells "one matched resume and its cover
  letter, per credit", but every letter reserves its own unit, so the letter takes a second credit.

## What Changes

- **Pro limits one thing: 300 matched resumes a month** (was 100). Everything else on Pro has no
  monthly limit:

  | Pro, each month                 | Today                    | After         |
  | ------------------------------- | ------------------------ | ------------- |
  | Matched resumes                 | 100, shared with letters | **300**       |
  | Cover letters                   | share the 100            | **Unlimited** |
  | Resume translations             | 100                      | **Unlimited** |
  | Additions to the career profile | 150                      | **Unlimited** |
  | Skills assessments              | Unlimited                | Unlimited     |

- **The longer terms cost less; monthly stays at $29.95.** Quarterly is the price the page shows
  first, and Rezi's is $19:

  | Pro term  | Today, per month (billed) | After, per month (billed) | Saving against monthly |
  | --------- | ------------------------- | ------------------------- | ---------------------- |
  | Monthly   | $29.95                    | $29.95 (unchanged)        |                        |
  | Quarterly | $23.95 ($71.85)           | **$19.95 ($59.85)**       | $30.00 (33%)           |
  | Annual    | $19.95 ($239.40)          | **$16.95 ($203.40)**      | $156.00 (43%)          |

- **"Unlimited" is protected and disclosed.** Unlimited work keeps an hourly limit and gains a daily
  one (60 a day for each feature, 30 for assessments), far above what a person does and low enough
  that a script cannot make an account cost more than it pays. The limit is stated beside the claim.
- **Pay as you go starts at $0.50 and falls to $0.30** (was $0.70 to $0.50):

  | Quantity | Today | After     | Example           | Profit after fees and serving |
  | -------- | ----- | --------- | ----------------- | ----------------------------- |
  | 10–24    | $0.70 | **$0.50** | 10 for **$5.00**  | $4.25 (85%)                   |
  | 25–59    | $0.60 | **$0.40** | 25 for **$10.00** | $8.94 (89%)                   |
  | 60–500   | $0.50 | **$0.30** | 60 for **$18.00** | $16.34 (91%)                  |

  The page can say "from $0.30 a resume". Why not a flat $0.30: design D5.

- **A credit includes its cover letter.** The first letter written for a resume that a credit paid
  for draws nothing.
- **The plans are described again**, in English and Spanish: the outcome first, one line for the one
  limit, then what is unlimited. The full copy is in design D7.
- **The limit rules move with it:** the meter, the usage view, the checks that forbid a false
  "unlimited", the terms of service and `docs/unit-economics.md`.

## Non-goals

- **No change to the monthly price**, no new plan and no new billing term. Quarterly stays the
  default term.
- **No change to Free** (2 resumes or letters, 2 translations, 5 additions, 3 assessments, once) or
  to the retired Starter plan.
- **No "unlimited resumes".** A cap is enforced, so it is stated as 300.
- **No refund or top-up for credits already bought.** They keep their value and gain the letter.
- **No change to prompts, models or the pipeline**, and no paid benchmark run.
- **No change to the affiliate or referral rates.**

## Impact

- **Capabilities, all modified:** `billing-plans`, `usage-metering`, `cover-letter`,
  `api-protection`, `plan-selection`, `marketing-site`. None is introduced.
- **Code:** `libs/core` (catalog, reservation rule, usage view), `apps/api` (meter, limits, letter,
  translation and career profile routes), `apps/web` (plans, checkout, gates, messages),
  `apps/marketing` (pricing, FAQ, terms, both languages), docs.
- **Depends on:** `ai-cost-and-speed` (#180), `recruiter-ready-resumes` (#181) and `fuller-resumes`
  (#182) being **live in production**. At the old cost of about 11 cents, 300 resumes cost about $33,
  more than the customer pays. Task 6.1 blocks the release on this.
- **Cost:** no new model calls. The most a Pro account can cost rises from about $1 to about $3 a
  month in heavy real use, and to about $14 for a script running at every limit all month. Every
  billing term stays profitable in both cases (design D2). Assessments are not in these figures:
  their cost is not measured yet (task 0.1).
- **PII:** none read, stored or changed. Three new counters hold numbers only, on the existing usage
  record, and follow its retention and deletion. The limiter's keys hold the account id, as today.
- **Existing customers:** the only Pro account is the owner's. It gets the new limits at once.
- **Adapter ownership:** unchanged.
