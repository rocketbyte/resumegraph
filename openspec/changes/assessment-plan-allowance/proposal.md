# assessment-plan-allowance

## Why

Skills assessments draw no allowance: every account can take as many as it likes. The product's
offer is changing to three assessments on Free and unlimited on Pro, and the marketing site may
only advertise what the meter enforces (`marketing-site-refresh`, #150, depends on this).

## What Changes

- **A new metered operation, `assessment`.** Free holds a one-time grant of three, the same shape
  as its other allowances. Pro and the retired Starter are unlimited, so nobody already paying
  loses anything.
- **A take counts when it is graded.** Opening a topic, starting a paper or abandoning one costs
  nothing. A retake counts. A grade that fails is refunded, and resending the same attempt does not
  draw twice.
- **Purchased credits never pay for an assessment.** Credits buy a matched resume and its letter.
- **Refused early, in the open.** Preparing is refused with `402` once the grant is spent, so a
  candidate is not sent through 21 questions they cannot score. The web app says so before Start,
  with the way to Pro, and shows what is left.
- **The plan catalog advertises it**, from the numbers the meter reads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `usage-metering`: the assessment allowance and the usage view.
- `skills-assessments`: "Assessments are free and rate limited" no longer holds on Free.
- `billing-plans`: `includes` states the allowance.

## Impact

- `libs/core`: `plans.ts` (catalog, `Usage`, `UsageView`), `billing/availability.ts`.
- `apps/api`: `metering/policy.ts`, `routes/assessments.ts`, `README.md`.
- `apps/web`: `features/billing/UsageGate.tsx`, `api/assessments.ts`, `features/assessments`,
  `routes/Assessments.tsx`, `messages/{en,es}.json`.
- **No adapter changes hands.** `UsageMeter` stays owned by `usage-metering`; the counters are new
  defaulted fields on the same document, so no migration is needed.
- **Existing accounts start at zero.** Assessments taken before this ships do not count.
- **Personal data.** Retention and deletion do not change: the counters are integers on the usage
  document and hold no content.
- No model call of ours. The rate limits stay on every plan, including unlimited ones.

## Non-goals

- Changing what a cover letter costs. A letter still draws on the same allowance as a tailoring.
- A monthly assessment allowance on Free.
- Selling assessments as a credit or pack.
