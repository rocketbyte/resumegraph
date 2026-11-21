# Tasks: cancelled-plan-allowance

## 1. Core (libs/core)

- [x] 1.1 `Subscription.cancelled_at`, set once on `subscription_cancelled` and on a sync to
      `cancelled`.
- [x] 1.2 `entitledPlan`: a cancelled record needs a readable future period end; an active or
      past-due record lapses `LAPSE_GRACE_DAYS` after its period end (manual grants exempt).
- [x] 1.3 `allowanceRenews`, `allowanceEnded`; `decideReservation(…, allowanceOpen)`;
      `UsageView.renews` / `allowance_ended`; the `allowance_ended` refusal in `availability`.

## 2. API (apps/api)

- [x] 2.1 One reconciler in the composition root, passed to the meter and the usage view.
- [x] 2.2 The meter skips an ended allowance; the usage view reports `renews`, `allowance_ended`
      and zero remaining.

## 3. Web (apps/web)

- [x] 3.1 The usage gate, the upgrade usage pill and the plan chip: a cancelled plan's allowance
      does not renew. English and Spanish copy.

## 4. Tests and checks

- [x] 4.1 Lifecycle: `cancelled_at` recorded once; no period end is free; the lapse grace; manual
      grants exempt; the allowance lasts the cancellation month only.
- [x] 4.2 Meter: a cancelled quarterly plan does not renew in the next month; credits still spend.
- [x] 4.3 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm nx format:check`.
- [ ] 4.4 `openspec validate cancelled-plan-allowance --strict`.
