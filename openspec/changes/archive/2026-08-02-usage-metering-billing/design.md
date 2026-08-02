## Context

The `UsageMeter` port (reserve/commit/release) exists and is called at `POST /runs` before any
LLM work. This change provides the real implementation: enforcement must be **atomic** — two
concurrent creates by a user at their limit must not both slip through — so `reserve` runs a
Firestore transaction over the user's usage counter. Billing (Stripe metered usage) is reported
through a separate `BillingPort` so the meter stays storage-only and the whole thing tests
offline with an in-memory meter.

## Goals / Non-Goals

**Goals:**

- Atomic per-plan monthly cap at run creation; over-limit refused with no LLM call.
- `release` refunds a failed run; `commit` reports metered usage to Stripe.
- A plan per user (default `free`) and a `GET /usage` view of plan + remaining quota.
- Fully offline-testable: an in-memory capped meter + a no-op billing port; enforcement logic
  verified without the emulator or a Stripe key.

**Non-Goals:**

- Checkout/subscription UI, proration, invoices. No live Stripe in the test graph.

## Decisions

- **Usage doc `usage/{uid}`** holds `{ plan, period, count }` where `period` is `YYYY-MM`.
  `reserve` runs a transaction: load the doc, roll the period over (reset `count`) if the month
  changed, refuse when `count >= limit(plan)`, else `count++` and return a reservation carrying
  the period. `release` decrements within a transaction (never below 0). `commit` reports the
  run to Stripe via `BillingPort` (best-effort; a failure there does not fail the run).
- **Plan catalog in core.** `PLAN_LIMITS: Record<PlanId, number>` (`free`, `pro`). Limits are
  data, changeable without code. The plan is read from the usage doc (seeded `free`).
- **`BillingPort` in core**, Stripe adapter in api. Default is a no-op reporter so dev/offline
  and tests don't need Stripe. The Stripe adapter reports metered usage (`meterEvents`) keyed by
  the user's Stripe customer/subscription; wiring real customers is a later credentialed step.
- **Meter logic shared, storage swapped.** The reserve/commit/release _policy_ (period roll,
  cap check, refund) is written once against a small `UsageCounters` transaction abstraction with
  two implementations: Firestore (`runTransaction`) for prod and in-memory for tests — so the
  exact enforcement path is unit-tested offline.
- **`GET /usage`** returns `{ plan, limit, used, remaining, period }` for the owner.

## Risks / Trade-offs

- [Race between two creates at the limit] → the Firestore transaction serializes read-check-
  increment; the in-memory impl is trivially atomic. Enforcement is not a non-transactional
  read-then-write.
- [Stripe reporting failure blocks a run] → avoided: billing is reported on `commit`
  best-effort and never fails the user's run; reconciliation is out of band.
- [Dev no-op meter/billing shipping to prod] → the composition uses the capped Firestore meter
  by default; the no-op is test/dev only, same posture as the other seams.

## Migration Plan

Additive: plan catalog + `Usage` schema + `BillingPort` in core; usage meter, billing adapter,
`GET /usage` in api; swap the default meter. New users seed `free` on first reserve. Rollback =
restore the allow-all meter default (reopens the gate — only for non-public envs).

## Open Questions

- Exact `free`/`pro` limits (placeholder `free: 3`, `pro: 100` per month) — product decision,
  data-only. Whether `commit` or a Cloud Function reconciles Stripe — start with inline
  best-effort on `commit`.
