# Design: subscription-refund-reverts

## Which refund ends the plan

The refunded purchase is read in the refund's transaction. `refundSubscription(current, purchase,
at)` ends the record when the purchase is a subscription payment made no earlier than the current
period's start (period end minus the held term) less 7 days, because renewals are charged a little
ahead. An earlier period's payment paid for time already used, so there is nothing to take back.
Manual grants and records already ended are untouched. `ended` is terminal for that subscription id,
so a late activation or renewal notification cannot revive it.

## Stopping the provider

A refund does not cancel a PayPal subscription. `stoppingRefundedBilling(apply, stop)` runs `stop`
after every refund event, whether newly applied or a redelivery, so a stop that failed is retried
when PayPal redelivers (the webhook answers 500 on the throw). The sweep also retries records with
`refunded_at` and no `billing_stopped_at`, since they are `ended` and no longer in the open listing.
`cancelSubscription` treats `SUBSCRIPTION_STATUS_INVALID` (already cancelled) as done.

## Full vs partial

PayPal states it on the original payment: a sale's `state` / a capture's `status` is
`partially_refunded` / `PARTIALLY_REFUNDED` after a partial refund. Those notifications translate
to no event. In the sweep a `PARTIALLY_REFUNDED` transaction counts as paid; a `REFUNDED` one is
recorded and then refunded (event id `ref:sale-<id>:refunded`; a second refund of one purchase
changes nothing).
