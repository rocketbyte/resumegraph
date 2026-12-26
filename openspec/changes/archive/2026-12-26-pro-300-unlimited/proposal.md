# pro-300-unlimited

## Why

Pro is better than its page says it is, and its limits are older than its costs.

- **Competitors at our price say "unlimited".** Rezi ($29 a month) and Huntr ($40) advertise unlimited AI
  on their paid plans. Next to them, "100 matched resumes or cover letters" and "100 translations" read as
  less, although few people would ever need more.
- **The limits were set for an old cost.** A tailored resume cost about 11 cents to make. Since
  `ai-cost-and-speed` (#180) it costs under one.
- **Cover letters use up resumes.** Someone who sends both with each application gets 50, not 100.
- **Customers cannot see what is unlimited**, or the day their resumes come back.
- **A credit does not deliver what it says.** The page sells "one matched resume and its cover letter, per
  credit", but the letter takes a second credit.

## What Changes

- **Pro limits one thing: 300 matched resumes a month.** Everything else has no monthly limit, and the meter
  enforces exactly what the page says:

  | Pro, each month                 | Today                    | After                    |
  | ------------------------------- | ------------------------ | ------------------------ |
  | Matched resumes                 | 100, shared with letters | **300**                  |
  | Cover letters                   | share the 100            | **Unlimited**            |
  | Resume translations             | 100                      | **Unlimited**            |
  | Additions to the career profile | 150                      | **Unlimited**            |
  | Skills assessments              | Unlimited                | Unlimited                |
  | Downloads with no watermark     | no monthly limit         | **said to be unlimited** |

- **Every place that shows the plan says so**, in English and Spanish: the marketing pricing section, FAQ and
  terms, and in the app the plans page, checkout, sidebar, account screen and limit messages.
- **Customers see their 300-resume window:** how many are left and the day they come back. The 300 can be used at
  any pace in the month.
- **"Unlimited" is protected by private limits.** Unlimited work has a daily safety limit (25 for each feature, 40 for cover letters, 10 for assessments), far above what a person does. Customers are not told of it: the figures stay on the server.
- **A credit includes its cover letter**, as the page already says: the first letter written for a resume that a
  credit paid for draws nothing.
- **Nothing that calls a model is left open.** Writing the same resume again, which had only an hourly limit, gains a
  daily one of 25.
- **Pro's description is rewritten**: who it is for, the one limit, then what is unlimited (design D5).

## Non-goals

- **No price change.** Pro stays at $29.95 monthly, $23.95 quarterly and $19.95 annually, on the same terms.
  PayPal plans are not touched.
- **No change to pay as you go prices** or its copy. Lower prices are left for a later change (design, Deferred).
- **No change to what Free or the retired Starter plan include.**
- **No "unlimited resumes".** A cap is enforced, so it is stated as 300.
- **No change to prompts, models or the pipeline**, and no paid benchmark run.

## Impact

- **Capabilities, all modified:** `billing-plans`, `usage-metering`, `cover-letter`, `api-protection`,
  `plan-selection`, `marketing-site`, `skills-assessments`, `user-preferences`, `app-shell`. None is introduced.
- **Code:** `libs/core` (catalog, reservation rule, usage view), `apps/api` (meter, limits, letter, translation
  and career profile routes), `apps/web` (plans, checkout, sidebar, account, gates, messages),
  `apps/marketing` (pricing, FAQ, terms, both languages), docs.
- **Depends on:** `ai-cost-and-speed` (#180), `recruiter-ready-resumes` (#181) and `fuller-resumes` (#182) being
  **live in production**. At the old cost, 300 resumes cost about $33, more than the customer pays. Task 6.1
  blocks the release on this.
- **Cost:** no new model calls. Heavy real use of everything, assessments included, costs about $3.81 a month, and
  every billing term stays profitable (design D2).
- **PII:** none read, stored or changed. The new counters hold numbers only, on the existing usage record, and
  follow its retention and deletion. The limiter's keys hold the account id, as today.
- **Existing customers:** the only Pro account is the owner's. It gets the new limits at once.
- **Adapter ownership:** unchanged.
