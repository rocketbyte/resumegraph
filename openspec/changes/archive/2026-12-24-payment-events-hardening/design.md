# Design: payment-events-hardening

## Three paths, one state

The webhook, the buyer's return and reconciliation all produce the same domain events with the
same `event_id` (`sale:<id>:completed` for a payment, `sub:<id>:…` for state), applied by the one
idempotent transaction in `payments/state.ts`. Adding the sweep adds no new way to change state —
only a new caller of `syncSubscription`, so whichever path lands second changes nothing.

`syncSubscription` returns the state first, then each completed payment: a payment renews the
record it describes, and a payment already recorded finds its purchase by provider reference and
writes nothing.

## The sweep

`makeReconcileSweep` pages `SubscriptionStore.listOpen` (every status but `ended`, by uid, 100 a
page), skips manual grants, and syncs each record. A record that fails is reported with
`retry: 'server'` and retried by the next sweep; success resolves it. Six hours bounds how stale a
renewal can be without hammering the provider; the request-path reconciler (throttled, 10 minutes
per account) still answers a returning user at once.

## Checking the webhook from production

CI never holds the PayPal secrets, so the check runs where they already are: the sweep calls
`notificationGaps` (the registered webhook's event types against `PAYPAL_WEBHOOK_EVENTS`) and
reports any gap. The provisioning command uses the same list, so "handled", "subscribed" and
"checked" are one constant.

## Unmappable notifications

Raised by the adapter only for types it acts on; an unhandled type is still `null` and 204.
`unknown_plan` answers 500 (`retry: 'provider'`) because fixing configuration makes the redelivery
succeed; `no_owner` answers 204 because redelivery cannot.
