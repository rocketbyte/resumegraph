# Proposal: usage-metering-billing

## Why

This is the **launch gate**: no billable LLM endpoint is publicly reachable until per-user run
caps are enforced. `runs-api` (#6) wired the `UsageMeter.reserve/commit/release` call site with
an allow-all default; this change fills it with real enforcement — a per-plan run cap checked in
the **same transaction** that creates a run — plus Stripe metered billing so paid usage is
reported. An unmetered Opus endpoint behind a signup form is the expensive failure mode; this
closes it.

## What Changes

- **ADD** capability `usage-metering`: a Firestore-backed `UsageMeter` that enforces a per-plan
  monthly run cap atomically — `reserve` refuses when the user is at their limit (so no run and
  no LLM call proceed), `commit` finalizes the count, `release` refunds a reservation when a run
  fails before consuming work. Usage resets per calendar month.
- **ADD** capability `billing-plans`: a plan catalog (`free`, `pro`) with per-plan run limits, a
  plan stored per user, a `BillingPort` for Stripe metered-usage reporting (real adapter behind
  the port; a no-op default keeps dev/offline open), and a `GET /usage` view of plan + remaining
  quota.
- Replace the allow-all meter in the composition root with the Firestore capped meter; report
  committed runs through the `BillingPort`.

## Impact

- **Owner:** `usage-metering`, `billing-plans` capabilities; the real `UsageMeter` and the
  `BillingPort` Stripe adapter that fill the seam from #6.
- **New in core:** plan catalog + `Usage` schema, `BillingPort`. **New in api:** Firestore usage
  meter, Stripe billing adapter (+ no-op default), `GET /usage`.
- **Cost:** the whole point — bounds LLM spend per user. No new LLM calls; Stripe metering calls
  are cheap and off the request hot path where possible.
- **PII:** usage counters are not PII; they key on `uid`. No resume data here.

## Non-goals

- No checkout / subscription-management UI (that's product surface; the plan is set on the
  account, upgrade flow can come later). No proration or invoicing logic beyond metered usage
  reporting. No live Stripe key required for the offline test graph.
