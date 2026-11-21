# Tasks: payment-events-hardening

## 1. Core

- [x] 1.1 `syncSubscription` returns state + completed payments; `notificationGaps`.
- [x] 1.2 `SubscriptionStore.listOpen`; `UnmappedPaymentNotificationError`; `payment.reconcile`.

## 2. API

- [x] 2.1 PayPal adapter: `PAYPAL_WEBHOOK_EVENTS`, sync with payments, gaps, unmapped errors.
- [x] 2.2 `billing/reconcile.ts`: one sync, the throttled reconciler, the sweep.
- [x] 2.3 Webhook route reports unmapped notifications (500 for an unknown plan, 204 otherwise).
- [x] 2.4 `paymentReconcileSweep` every 6 hours; Firestore and in-memory `listOpen`.
- [x] 2.5 `api:sync-payment-webhook` (`--dry-run`, `--check`); README "Payment notifications".

## 3. Tests and checks

- [x] 3.1 The sweep records a missed renewal once and reports a webhook gap.
- [x] 3.2 An unknown plan is raised, not dropped.
- [x] 3.3 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm nx format:check`.
- [ ] 3.4 Run `api:sync-payment-webhook` against live and sandbox; remove the sandbox webhook
      pointing at production.
- [ ] 3.5 `openspec validate payment-events-hardening --strict`.
