# payment-events-hardening

## Why

An audit of the live payment flow (2026-11-21) found production entitlement working only because
the buyer's return, in-app cancellation and the stale-record reconciler apply events themselves:

- **No webhook delivered in 30 days.** The live API's request logs show no PayPal notification
  since 2026-10-21. The registered sandbox webhooks are subscribed to 7 of the 12 types the API
  handles; renewals (`PAYMENT.SALE.COMPLETED`), failed charges and sale refunds are among the
  missing.
- **Subscription payments are never recorded.** Every production purchase is a credit pack. A
  subscription's first charge has usually not settled when the buyer returns, and its renewal
  notification never arrives, so subscription revenue has no purchase record — and a referral
  commission, written only with a purchase, can never be earned on one (#160).
- **A lost notification waits for its owner.** Reconciliation runs only when the account is used,
  so an inactive subscriber's renewal, failure or cancellation is never recorded.
- **A notification that cannot be applied is dropped silently**: an unknown provider plan or a
  missing account reference is acknowledged and forgotten, which is how somebody pays and never
  gets the plan.

## What Changes

- **A scheduled reconcile sweep** (`paymentReconcileSweep`, every 6 hours) re-reads every
  subscription the provider may still bill and applies its state **and its completed payments**,
  so a missed renewal, failure or cancellation is recorded within one sweep, purchase and
  commission included. Idempotent with the webhook and the return: the same payment has one event
  identity everywhere.
- **The sweep checks the notification setup** and reports a gap (an unregistered webhook id, a
  missing event type) as a failure.
- **A provisioning command** (`api:sync-payment-webhook`) subscribes the webhook to the one list
  of handled types (`PAYPAL_WEBHOOK_EVENTS`), with `--dry-run` and `--check`.
- **Unmappable notifications are reported** (`UnmappedPaymentNotificationError`): an unknown plan
  answers 500 so the provider redelivers it once configuration is fixed; one with no account
  reference is acknowledged. Both reach Sentry.

## Capabilities

### Modified Capabilities

- `payments`: notifications that cannot be applied are reported; the sweep is a third path that
  converges on the same state, and records payments.

## Impact

- **libs/core**: `PaymentPort.syncSubscription` returns the state and the completed payments;
  `PaymentPort.notificationGaps`; `SubscriptionStore.listOpen`; `UnmappedPaymentNotificationError`;
  failure process `payment.reconcile`.
- **apps/api**: the PayPal adapter (owner of `PaymentPort`, `payments`, #29) implements them;
  `billing/reconcile.ts` (sync, throttled reconciler, sweep); the webhook route reports unmapped
  notifications; `paymentReconcileSweep` in `main.ts`; `dev/sync-payment-webhook.ts`; the
  Firestore subscription store lists open records.
- **Operations**: run `api:sync-payment-webhook` against live and sandbox; remove the sandbox
  webhook that points at the production API.
- **Cost**: one or two provider reads per open subscription per sweep; zero LLM spend. **PII**:
  none — failure records hold the provider subscription id and the account uid only.
