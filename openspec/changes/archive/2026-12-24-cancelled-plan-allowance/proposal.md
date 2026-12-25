# cancelled-plan-allowance

## Why

A cancelled subscription has no live PayPal subscription behind it, yet the account kept receiving
a fresh monthly allowance. The allowance resets on the 1st of every calendar month, and a cancelled
plan is kept until its paid period ends, so every month boundary inside that period renewed it:
once for a monthly plan, up to twice for a quarterly one and eleven times for an annual one.

Two gaps could also keep an account on a paid plan, renewing monthly, for good:

- a cancelled record with no readable period end counted as open forever;
- an `active` record whose renewal or cancellation notification was lost kept its plan whatever
  its date, because only the account screen re-read a stale record from the provider, never the
  meter that enforces it.

## What Changes

- **A cancelled plan's allowance does not renew.** Through the calendar month it was cancelled in,
  what is left of that month's allowance can be used. From the next month the plan's allowance is
  over: only purchased credits are drawn. The plan itself (its features) holds to the end of the
  paid period, then the account is on the free plan.
- **The cancellation date is recorded** (`cancelled_at`, first record wins). Records cancelled
  before it existed fall back to `updated_at`.
- **A cancelled record with no readable period end is free**: there is nothing left to honour.
- **An active or past-due record more than 16 days past its period end with no renewal is free**
  (`LAPSE_GRACE_DAYS`), longer than the provider's retry window. Plans granted by hand are exempt.
- **The meter reconciles a stale record** (past its period end) with the provider before it
  enforces, as the usage view already did. One reconciler, one throttle, serves both.
- **`GET /usage` says whether the allowance renews** (`renews`) and whether a cancelled plan's
  allowance is over (`allowance_ended`, with remaining counts at zero). The app stops promising that
  the allowance "renews next month" for a cancelled plan, and a new refusal reason,
  `allowance_ended`, says the plan is cancelled and points at credits or plans.

## Non-goals

- Refunds or proration for the unused part of a cancelled longer term.
- Changing how Free's one-time grant works after the plan ends.

## Capabilities

### Modified Capabilities

- `usage-metering`: the monthly reset skips a cancelled plan; the enforced plan guards against
  stale records; the usage view reports `renews` and `allowance_ended`, and the meter reconciles.
- `payments`: cancellation keeps the plan to the period end but no longer renews its allowance.

## Impact

- **libs/core**: `Subscription.cancelled_at`; `entitledPlan` (no period end, lapse grace);
  `allowanceRenews`, `allowanceEnded`, `LAPSE_GRACE_DAYS`; `decideReservation(…, allowanceOpen)`;
  `UsageView.renews` / `allowance_ended`; the `allowance_ended` refusal.
- **apps/api**: the meter takes the shared reconciler and applies `allowanceEnded`; the usage view
  reports the new fields; the lifecycle records `cancelled_at`.
- **apps/web**: the usage gate, the upgrade page's usage pill and the plan chip say a cancelled
  plan's allowance does not renew. English and Spanish copy.
- **Existing records**: an account cancelled before this month loses the plan's allowance at once
  (credits are untouched); a cancelled record with no period end drops to free.
- **Cost**: zero LLM spend. **PII**: none; `cancelled_at` is a date on an existing record.
