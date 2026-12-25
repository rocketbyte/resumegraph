# free-plan-one-time-grant

## Why

The Free plan renews every month: 2 matched resumes or cover letters, 2 translations and 5
career-profile additions, back to full on the first of each month. That makes Free a small
subscription that never has to be paid for, and a search that fits in two applications a month
never needs to pay at all. Free is meant to let a candidate see what the product does, then
buy — the way a pack of credits is bought.

## What Changes

- **Free's allowances are a one-time grant.** An account receives them once and they never
  renew. Paid plans keep their monthly allowance unchanged.
- **A downgrade grants nothing new.** What the account drew from the grant is counted for the
  life of the account, so a candidate who used the grant, subscribed, and later cancelled is
  back on Free with nothing left of it — only purchased credits.
- **Existing free accounts keep what they used this month.** The one-time counters are seeded
  from the current month's usage on a free account the first time it is read, so nobody gets a
  fresh grant when this ships. Usage from earlier months is not counted.
- **Copy.** Every sentence that says Free renews ("each month", "this month", "renews next
  month") is rewritten for Free, in English and Spanish, on the app and the landing page. The
  credits line "used only after your monthly allowance runs out" becomes plan-neutral.
- **One rollover.** The four copies of the month-roll normalizer (Firestore counters, payment
  state, dev memory, test memory) become one function in `libs/core`, so the rule that the grant
  survives the roll is stated once.

## Capabilities

### Modified Capabilities

- `usage-metering`: Free draws from a one-time grant that the period roll carries; a reservation
  records that it drew from the grant, and a release refunds it there.
- `billing-plans`: each plan states whether its allowance renews; Free's inclusions say the
  allowance never expires instead of "each month".

## Impact

- `libs/core`: `plans.ts` (`renews`, grant counters on `Usage`, `rollUsage`, `allowanceUsed`,
  `grant` reservation source, Free's inclusions), `billing/availability.ts` (`grant_spent`).
- `apps/api`: `metering/counters.ts`, `metering/policy.ts`, `payments/state.ts`,
  `dev/memory.ts`, `testing/in-memory-meter.ts`. The `UsageMeter` adapter owner is unchanged
  (`usage-metering-billing`).
- `apps/web`: usage gate, plan chip, upgrade context, translation hint, en/es messages.
- `apps/marketing`: FAQ and the Spanish catalog strings.
- **Data:** three integer counters added to `usage/{uid}`, defaulted, no migration. No PII — the
  document is keyed on uid and holds counts only; account deletion already removes it. Deleting
  an account and signing up again receives a new grant, as it would today.
- **Zero LLM spend.**
