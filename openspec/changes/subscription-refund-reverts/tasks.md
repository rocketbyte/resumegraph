# Tasks: subscription-refund-reverts

- [x] 1.1 Core: `refunded_at`, `billing_stopped_at`, `refundSubscription`, `listBillingToStop`,
      `cancelSubscription(id, reason?)`.
- [x] 1.2 Refund transaction ends the subscription for the current period's payment.
- [x] 1.3 `payments/refund.ts`: stop provider billing after every refund; the sweep retries.
- [x] 1.4 PayPal adapter: partial refunds take nothing back; idempotent cancel; refunded
      transactions in `syncSubscription`.
- [x] 1.5 Tests: current refund ends the plan, stops billing once, keeps credits; earlier refund
      leaves the plan; credits survive cancellation and add up on a new plan.
- [x] 1.6 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `format:check`.
- [ ] 1.7 `openspec validate subscription-refund-reverts --strict`.
