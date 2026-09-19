# subscription-lifecycle

## Why

Payments activate a plan, and nothing after that is modelled. The subscription record describes the
day it was bought and then drifts away from what the provider is actually doing:

- **Renewals are never recorded.** The provider's renewal notification is ignored, so
  `current_period_end` never advances. Once it passes, the usage view "reconciles" by re-reading the
  activation. That yields the already-applied activation event, so nothing is written, and the
  provider is called again on **every** `GET /usage` from then on.
- **A failed renewal changes nothing.** The payment-failed notification is ignored, and a suspension
  is recorded as the terminal `ended`, although the provider can still recover and reactivate it.
- **A cancelled plan past its end date stays paid** until a notification arrives, because
  entitlement ignores the period end.
- **Order refunds never match their purchase.** The refund's own id is looked up where the capture
  id was stored, so refunded credits are never taken back.
- **Switching term rewrites the term at once.** The provider bills the new term only from the next
  cycle, so for the rest of the paid period the account claims a term it is not on.
- **The browser learns about any of this only on reload.** Usage lives in shell state that is
  fetched once. An AI action finds out that its allowance is gone only when the server refuses it.

## What Changes

- **A subscription state machine in `libs/core`.** It is pure and framework-free: states
  `active`, `past_due`, `cancelled` (pending cancellation), `suspended` and `ended`, with an explicit
  transition table. It is the only code that changes a subscription record. Events that arrive out
  of order, or that concern a subscription the account has replaced, are ignored rather than applied.
- **Entitlement is a function of state and time.** `active` and `past_due` (the provider is still
  retrying) keep the plan. `cancelled` keeps it until the period end, and then no longer. `suspended`
  and `ended` fall back to free.
- **The event set grows to the lifecycle.** New events: a renewal payment received, a payment
  failed, a subscription suspended, a term change scheduled, and a provider snapshot used for
  reconciliation. Purchases are recorded from **payments** (money that moved), keyed by the
  provider's payment id, so the buyer's return and the notification record one purchase.
- **Term switches are scheduled, not immediate.** Approving a switch records a **pending term**,
  effective at the period end. The term changes when the first payment on the new term arrives.
  Switching back to the held term before renewal cancels the scheduled switch.
- **Reconciliation actually reconciles**, from a provider snapshot, and is throttled per account.
- **Cancelling goes through the same idempotent event path** as the provider's notification.
- **One availability rule for both sides.** The meter's reserve decision and the UI's "can I start
  this?" are both derived from `libs/core`, so the button and the server cannot disagree.
- **The web app holds billing state in a query cache** (TanStack Query). Any screen reads usage
  without prop drilling and without refetching. The cache refetches on focus and polls briefly while
  a provider change is settling. A banner and toasts report the transitions: payment failed,
  suspended, renewed, switch scheduled.

## Capabilities

### New Capabilities

- `subscription-lifecycle`: the state machine, entitlement by state and time, the owner-facing
  lifecycle view, and how the web app keeps it current and surfaces it.

### Modified Capabilities

- `payments`: the closed event set, purchase recording from payments, cancellation through events,
  term switch as a scheduled revision, and refund correlation.
- `usage-metering`: the enforced plan follows the lifecycle, and reconciliation is from a provider
  snapshot, throttled.
- `plan-selection`: the held plan's card shows a scheduled switch and lets it be undone.

## Impact

- `libs/core`: `billing/lifecycle.ts` (state machine and entitlement), `billing/availability.ts`
  (the reserve decision and UI availability), `PaymentEvent` additions, `PaymentPort.confirm`
  returning a list, `PaymentPort.syncSubscription`, and the `Subscription` / `SubscriptionView`
  fields `pending_term`, `payment_retry_at` and `revision`. The `suspended` status is added.
- `apps/api`: the PayPal adapter maps renewals, failures, suspension, updates, refunds and reversals.
  **Adapter owner:** `payments-checkout` remains the owner of the PayPal `PaymentPort` adapter, and
  this change extends it. `applyPaymentEvent` delegates to the state machine.
  `apps/api/src/billing/service.ts` holds the billing use-cases, and the routes become HTTP only.
  The meter uses the shared decision. Reconciliation is throttled.
- `apps/web`: `@tanstack/react-query`, `features/billing` (provider, hooks, notices), plan card and
  billing section states, and availability gating on the AI entry points.
- **Provider configuration:** both webhooks must subscribe to `BILLING.SUBSCRIPTION.ACTIVATED`,
  `.UPDATED`, `.CANCELLED`, `.SUSPENDED`, `.EXPIRED`, `.PAYMENT.FAILED`, `PAYMENT.SALE.COMPLETED`,
  `.REFUNDED`, `.REVERSED`, `PAYMENT.CAPTURE.COMPLETED`, `.REFUNDED` and `.REVERSED`.
- **PII:** none added. The new fields are an enum, a date and a counter on an existing record. The
  account's delete path is unchanged.
- **Zero LLM spend.**

## Non-goals

- **Proration and immediate term changes.** The provider applies a revised plan from the next cycle
  and does not prorate. The product promises exactly that.
- **Resuming a cancelled subscription.** The provider cannot reactivate a cancelled subscription.
- **A push channel.** A held-open stream per signed-in user would occupy one of the API instance's
  8 concurrency slots for up to 10 minutes. Focus refetch plus settle-polling reaches the same screen
  within seconds of the provider acting on something the user did, and within one focus for
  anything else.
- **Collecting an outstanding balance in-app.** Recovery happens at the provider, and the app links
  there.
