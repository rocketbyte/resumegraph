# subscription-lifecycle — Design

## Context

A subscription record holds a plan, a term, a status, a period end and a pending-cancellation flag.
It is written from three places: `applyPaymentEvent`, `POST /billing/cancel` (a direct upsert), and
reconciliation (a direct upsert). Only the first is idempotent, and none of them checks whether a
transition makes sense from the current state.

PayPal Subscriptions v1, as documented:

- `revise` switches plan within a product. "The new price is effective starting on the next billing
  cycle. Proration … [is not] automatically supported." Wallet-funded subscriptions must re-consent
  through the `approve` link. "If re-consent is not done … the subscription continues to be billed
  on the existing plan."
- A renewal raises `PAYMENT.SALE.COMPLETED`, with the subscription in `billing_agreement_id`.
- A failed payment is retried twice per cycle. After `payment_failure_threshold` failed cycles, the
  subscription becomes `SUSPENDED`, which is recoverable, not terminal.
- `GET /subscriptions/{id}/transactions?start_time&end_time` lists the sales with their ids.
- `PayPal-Request-Id` is documented for create and capture only.

## Decisions

### 1. The state machine is pure and lives in `libs/core`

`transitionSubscription(current, event, at) → { next, outcome }`. It has no I/O, so it can be tested
table by table and reused by any adapter.

| from \ event | activated | payment_received | payment_failed | term_scheduled | cancelled | suspended | ended  | synced    |
| ------------ | --------- | ---------------- | -------------- | -------------- | --------- | --------- | ------ | --------- |
| none         | active    | ignore           | ignore         | ignore         | ignore    | ignore    | ignore | as stated |
| active       | active¹   | active⁵          | past_due       | active+pending | cancelled | suspended | ended  | as stated |
| past_due     | active¹   | active           | past_due       | active+pending | cancelled | suspended | ended  | as stated |
| cancelled    | ignore⁴   | cancelled²       | ignore         | ignore         | cancelled | suspended | ended  | as stated |
| suspended    | active    | active           | ignore         | ignore         | cancelled | suspended | ended  | as stated |
| ended        | active³   | ignore           | ignore         | ignore         | ignore    | ignore    | ended  | ignore    |

1. Same subscription: the period is refreshed and the plan kept. A different subscription replaces
   the record (re-subscribing).
2. A final payment on a cancelled subscription advances the period and keeps it cancelled.
3. Only a **different** subscription can leave `ended`, because an ended provider subscription never
   comes back.
4. The same subscription cannot be reactivated after a cancellation, so this is a late notification.
   A different subscription replaces the record.
5. Dates only move forward. A late event carrying an older period end never rewinds a renewal.

Every event except `activated` for a new subscription must name the subscription on record.
Otherwise it is ignored. This is what stops a late notification about a replaced subscription from
rewriting the current one. `ignore` still records the event id, so a retry does not keep asking.

`revision` increments on every applied change. It is the cheap "has anything changed" signal the web
client compares.

### 2. Entitlement is state plus time

`entitledPlan(sub, now)`:

- `active` and `past_due` return the plan. The provider is still retrying, and cutting access on the
  first decline punishes an expired card.
- `cancelled` returns the plan while `now < current_period_end`.
- `suspended` and `ended` return free.

The meter and the usage view both call it, so a cancelled plan stops the moment its period ends,
with or without a notification.

### 3. Purchases come from payments, not activations

Activation grants the plan. A **payment** records a purchase, keyed by the provider's payment id,
and the apply step skips a payment whose purchase already exists. So:

- On return, `confirm` reads the subscription and its transactions, and yields `[activated,
payment_received…]`.
- The notification yields the same `payment_received` with the same id `sale:<id>:completed`.
- A renewal is a purchase at the amount actually charged.

`confirm` therefore returns a list. One approval can establish several facts, and each fact keeps its
own idempotency key.

### 4. A switch is scheduled, and the renewal applies it

Approving a revision yields `term_change_scheduled { term, effective_at: period end }`, which sets
`pending_term`. The term changes on the next `payment_received` whose amount is the pending term's
billed amount (`termForAmount` in core). Otherwise it changes on a payment whose provider plan maps
to it. The amount is the objective fact of what was bought, and PayPal does not document whether
`plan_id` changes at approval or at the cycle, so this works either way.

This matches how app stores handle a same-tier "crossgrade" to another duration: the change is
deferred to the renewal date and nothing is charged today. Charging the quarterly amount now and
starting it later would bill for a period that has not begun, invite refunds, and is not what the
provider does.

Undo: asking to switch to the **held** term while a switch is pending revises back onto the held
plan and clears `pending_term`.

A cancellation clears `pending_term`, because the provider will never bill it.

### 5. Reconciliation from a snapshot, throttled

`PaymentPort.syncSubscription(id)` reads the subscription and yields `subscription_synced { status,
current_period_end }`, keyed by `(id, status, next_billing_time)`. A renewal that advanced the date
is therefore a new event, and a repeat is not. The usage view calls it only when the record is past
its period end, at most once per account per 10 minutes per instance. That stops a PayPal call on
every request while a payment is being retried.

### 6. Use-cases in a billing service, routes as HTTP

`apps/api/src/billing/service.ts` exposes `checkout`, `confirmReturn`, `switchTerm`, `cancel`,
`handleNotification` and `reconcile`. Each returns a tagged result (`{ ok: true, … } | { ok: false,
error }`), which the routes map to status codes. Ownership checks, state preconditions and "apply
then read the view" sit in one place, independent of Hono.

### 7. One availability rule

`decideReservation(plan, usage, operation)` in core returns `{ source: 'allowance' | 'credit' } |
null`. The meter runs it inside its transaction. `availability(view, operation)` answers the same
question from the owner-facing view: `{ allowed: true, source } | { allowed: false, reason:
'allowance_spent' | 'plan_suspended' }`. The UI disables an AI action with that reason and a way to
get more. The server remains the authority, and the UI only avoids a guaranteed refusal.

### 8. Web: a query cache, refetch on focus, poll while settling

TanStack Query owns `['billing','usage']` and `['billing','purchases']`. `BillingProvider` sits inside
the shell and exposes `useBilling()` / `useAvailability(op)`. Components outside it (unit tests)
read `null` and treat availability as unknown, which means allowed.

- `staleTime` 30s, refetch on focus and reconnect, and a 5-minute interval while visible.
- **Settling:** after a return, switch or cancel, the cache polls every 2s for up to 60s, or until the
  revision changes and nothing is awaiting the provider.
- Mutations write the returned usage into the cache (`setQueryData`), so no second round trip.
- AI actions invalidate usage when they finish, so the remaining count is current.
- `BillingNotices` compares consecutive views. It shows a persistent banner for `past_due` and
  `suspended`, and a toast on a transition (renewed, switch scheduled or applied, cancelled,
  reactivated).

### 9. Security

- Webhook verification is unchanged: signature over raw bytes, missing headers refused unasked.
- For a renewal, an update or a refund, the adapter re-reads the authoritative object (subscription or
  capture) rather than trusting fields it cannot verify (`custom` on a sale is undocumented).
- Every browser-supplied reference is owner-checked against every event it yields, not just the
  first.
- Amounts are never taken from the client. A renewal whose currency differs from the catalog is
  recorded as money received, but it never changes the term.

## Risks / Trade-offs

- **Two PayPal reads on return** (subscription and transactions). This only happens on the return
  path, and it removes a class of duplicate purchases.
- **Transactions may lag activation by seconds.** Then the return records the activation only, and
  the notification records the purchase. The settle-poll shows it when it lands.
- **Legacy purchases.** Activations before this change recorded a purchase keyed by subscription id.
  The first renewal of those accounts records normally. Nothing is double-counted, because the keys
  differ.

## Migration Plan

No stored-shape migration. New fields are optional, and `revision` defaults to 0. Deploy API and web
together, and add the webhook event types listed in the proposal to both webhooks.
