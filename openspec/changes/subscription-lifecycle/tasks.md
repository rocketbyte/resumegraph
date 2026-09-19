# subscription-lifecycle — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `billing/lifecycle.ts`: `transitionSubscription`, `entitledPlan(sub, now)`,
      `termForAmount`, and the `suspended` status. Add `pending_term`, `payment_retry_at` and
      `revision` to `Subscription` and to the view.
- [x] 1.2 `billing/availability.ts`: `decideReservation` (used by the meter) and
      `availability(view, op)` (used by the UI).
- [x] 1.3 `PaymentEvent`: `subscription_payment_received`, `subscription_payment_failed`,
      `subscription_suspended`, `subscription_synced`, and `subscription_term_change_scheduled`,
      which replaces `subscription_term_changed`. `confirm` returns a list. Add
      `syncSubscription`.
- [x] 1.4 Table tests for the transition function and availability.

## 2. API (apps/api)

- [x] 2.1 PayPal adapter: confirm a subscription as activation plus completed transactions.
      Map `PAYMENT.SALE.COMPLETED` (re-reading the subscription), `BILLING.SUBSCRIPTION.PAYMENT.FAILED`,
      `.SUSPENDED` (no longer `ended`) and `.UPDATED` (re-read, schedules a term).
      `syncSubscription`.
- [x] 2.2 PayPal adapter: refunds and reversals resolve to the original payment reference. Order
      captures use the `up` link and re-read the capture. Sales use `sale_id` and re-read the sale's
      subscription.
- [x] 2.3 `applyPaymentEvent` delegates subscription events to the state machine. It records
      purchases from payments, deduplicated by reference, and bumps `revision`.
- [x] 2.4 `billing/service.ts`: checkout, confirm (all events owner-checked), switch (schedule,
      undo, preconditions), cancel through the event path, and reconcile (snapshot, throttled).
      Routes map results to HTTP.
- [x] 2.5 The meter uses `decideReservation` and `entitledPlan(sub, now)`.
- [x] 2.6 Tests: adapter mappings, apply (renewal promotes the pending term, one purchase from two
      paths), service/route (switch undo, past due refused, cancel converges), and reconcile
      throttle.

## 3. Web (apps/web)

- [x] 3.1 Add `@tanstack/react-query`. `features/billing`: `BillingProvider`, `useBilling`,
      `useAvailability`, settle polling, and mutations writing the cache.
- [x] 3.2 The shell reads billing from the provider. `BillingNotices` shows a banner for past due
      and suspended, and toasts on transitions.
- [x] 3.3 `PlanCard`: a pending switch on its term with the date, "keep <term>" to undo, and no
      switch while past due. `BillingSection`: pending switch, past due and suspended.
- [x] 3.4 Gate the AI entry points (start résumé, add to record, cover letter) on `useAvailability`,
      and refresh usage when they finish.
- [x] 3.5 Tests for the card's pending state and for availability gating.

## 4. Provider configuration

- [ ] 4.1 Subscribe both webhooks to the event types listed in the proposal.

## 5. Verification

- [x] 5.1 `nx run-many -t test typecheck lint` for `core`, `api` and `web`.
- [x] 5.2 `openspec validate subscription-lifecycle --strict`.
- [ ] 5.3 Sandbox: subscribe, switch mid-period, then use the simulator to send a renewal, a payment
      failure and a suspension. Record whether `plan_id` changes at approval or at the cycle.
