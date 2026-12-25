# subscription-refund-reverts

## Why

Refunds were half handled. A refunded **credit pack** took its credits back, but a refunded
**subscription payment** changed nothing: the plan and its allowance stayed as if paid, and PayPal —
which does not cancel a subscription when a payment is refunded — went on billing it. A partial
refund (a goodwill gesture) reverted a whole credit pack. A refund whose notification was lost was
never recovered.

The rule, from the product owner (2026-11-21):

- **Bought credits are permanent.** They survive a cancellation, a plan ending and every plan
  change, and a later purchase adds to them. Only a refund of the pack that bought them takes them
  back. The monthly plan allowance stays use-it-or-lose-it; it is never banked.
- **Money refunded takes back what it paid for.** A full refund of the subscription payment for
  the current period ends the plan now: the account is on Free, the plan's allowance goes with it,
  and the provider stops billing. Bought credits stay.

## What Changes

- **A full refund or reversal of the current period's subscription payment ends the
  subscription** (`refundSubscription` in the lifecycle), in the same transaction as the refund,
  and marks it `refunded_at`. A refund of an earlier period's payment leaves the plan (that period
  was used); its referral commission is still reversed.
- **The provider stops billing it**: after the refund the API cancels the subscription at PayPal
  (`makeStopRefundedBilling`) and marks `billing_stopped_at`. A failure is retried by PayPal's
  redelivery and by every reconcile sweep (`listBillingToStop`). Cancelling twice is harmless.
- **Only a full refund reverts.** A partial refund of a sale or capture is acknowledged and takes
  nothing back, for credit packs and subscriptions alike.
- **The sweep recovers missed refunds**: a refunded subscription payment in the provider's
  transaction list is recorded and refunded.

## Capabilities

### Modified Capabilities

- `payments`: purchases and refunds — what a refund takes back, and that bought credits are
  permanent otherwise.

## Impact

- **libs/core**: `Subscription.refunded_at` / `billing_stopped_at`; `refundSubscription`;
  `SubscriptionStore.listBillingToStop`; `PaymentPort.cancelSubscription(id, reason?)`.
- **apps/api**: `payments/apply.ts` (refund ends the plan), `payments/refund.ts` (stop billing),
  the PayPal adapter (owner of `PaymentPort`, #29: partial refunds, idempotent cancel, refunds in
  `syncSubscription`), the sweep, the Firestore and in-memory subscription stores.
- **apps/web**: none — an ended plan already shows as Free.
- **Cost**: zero LLM spend. **PII**: none; two dates on an existing record.
- **Not covered**: a credit-pack refund whose notification is lost (orders are not in the
  subscription sweep); partial refunds do not reduce a referral commission.
