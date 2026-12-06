# Design: cancelled-plan-allowance

## The rule, in one place

`libs/core/src/lib/billing/lifecycle.ts`:

- `allowanceRenews(subscription)`: false once the subscription is `cancelled`.
- `allowanceEnded(subscription, now)`: cancelled, and `now` is in a later calendar month than
  `cancelled_at` (or `updated_at` for older records). An unreadable date counts as ended.
- `entitledPlan(subscription, now)`: a cancelled record needs a readable period end in the future;
  an active or past-due one stops granting its plan `LAPSE_GRACE_DAYS` (16) after its period end
  unless it is a manual grant.

The meter (`metering/policy.ts`) passes `!allowanceEnded` to `decideReservation`, which then skips
the plan allowance and draws only credits. The usage view reports the same through `renews`,
`allowance_ended` and zeroed `*_remaining`, and `availability` in core answers `allowance_ended` so
every screen says the same thing.

## Why the month it was cancelled in

The counters are per calendar month. Ending the allowance at the end of the cancellation month,
rather than at the moment of cancelling, keeps what the account already had this month and never
hands out a new one. No counter is rewritten, so the rule cannot disagree with a counter roll made
by another writer (a credits purchase, a refund).

## Reconciliation in the meter

`createReconciler` is built once in the composition root and passed to both `createMeter` and
`makeUsageView`. A record past its period end is re-read from the provider before it is enforced
(throttled to once per account per 10 minutes, best-effort). With it, a lost notification is
corrected on the next metered request; `LAPSE_GRACE_DAYS` is the backstop when the provider cannot
be reached.

## Risks

- **Longer terms cancelled early** lose the remaining months' allowances (they keep the plan's
  features and their credits). This is the intended rule; refunds stay a manual decision.
- **A legitimate subscriber with a stale record** (renewal notification lost): reconciliation on
  the next request extends the period from the provider, long before the 16-day backstop.
