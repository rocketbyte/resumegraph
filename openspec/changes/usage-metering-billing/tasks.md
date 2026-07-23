## 1. Core (libs/core)

- [x] 1.1 `plans.ts`: `PLAN_LIMITS` (`free`, `pro` → monthly run limit), `PlanId` type,
      `UsageSchema` (`uid`, `plan`, `period`, `count`), `UsageViewSchema`
      (`plan`, `limit`, `used`, `remaining`, `period`); export from barrel
- [x] 1.2 `ports/billing.ts`: `BillingPort` (`reportUsage(uid, quantity)`)

## 2. Metering policy (shared) + stores (apps/api)

- [x] 2.1 `metering/policy.ts`: reserve/commit/release policy over a `UsageCounters` transaction
      abstraction (period roll, cap check, refund ≥ 0)
- [x] 2.2 `adapters/firestore-usage-meter.ts`: `UsageCounters` via Firestore `runTransaction`
      over `usage/{uid}`; wrap with the policy → `UsageMeter`
- [x] 2.3 `adapters/stripe-billing.ts`: `BillingPort` via Stripe meter events (SDK only here);
      `noopBilling` default
- [x] 2.4 `testing/in-memory-meter.ts`: in-memory `UsageCounters` + capped `UsageMeter` for tests

## 3. Wiring (apps/api)

- [x] 3.1 `composition.ts`: default `meter` = Firestore capped meter (billing via `BillingPort`,
      no-op default); still overridable in tests
- [x] 3.2 `routes/usage.ts`: `GET /usage` — owner-scoped plan + used/remaining for the period
- [x] 3.3 Report usage on `commit` best-effort (never fail the run on a billing error)

## 4. Tests (apps/api)

- [x] 4.1 Cap enforcement: N reserves succeed, the (N+1)th is refused; via `POST /runs` the
      over-limit request returns a quota error with no LLM call
- [x] 4.2 Release refunds: a released reservation frees a slot in the same period
- [x] 4.3 Period roll: a new month resets counted usage
- [x] 4.4 Commit reports via `BillingPort`; a throwing billing port does not fail the run
- [x] 4.5 `GET /usage` returns plan/limit/used/remaining, owner-scoped

## 5. Validate

- [x] 5.1 `nx run-many -t typecheck lint test build` green offline (no Stripe/emulator)
- [x] 5.2 `openspec validate usage-metering-billing --strict` passes
