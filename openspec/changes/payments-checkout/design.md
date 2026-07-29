# Design: payments-checkout

## Context

Everything needed to charge someone exists except the charging. `PLANS` holds a price and a run
limit per plan; `usage/{uid}` holds `{ plan, period, count }` and the meter enforces
`count < planLimit(plan)` inside a Firestore transaction; the marketing page renders the catalog at
build time; the account screen renders it at runtime. The single missing link is that `plan` is
written once, as `'free'`, by `normalize()` in `counters.ts`, and no code path ever writes anything
else.

The thing that looks like the missing link is not. `BillingPort.reportUsage(uid, quantity)` posts a
Stripe **meter event** per committed run — usage-based billing, where the customer is charged for
what they consumed after the fact. This product sells an allowance in advance. The two models want
opposite plumbing: metered billing needs a faithful post-hoc event stream and no cap; prepaid plans
need a cap enforced before the spend and no event stream at all. The adapter has also never run —
`STRIPE_SECRET_KEY` is unset everywhere, `composition.ts` selects `noopBilling`, and no request has
ever left the process. Removing it costs nothing that was working.

## Goals / Non-Goals

**Goals:**

- Take recurring and one-time payments, in production, globally.
- Put the provider behind a port so a second one is an adapter and a config mapping, not a
  refactor. The domain must not learn what a `plan_id` looks like at PayPal.
- Make defining a plan a catalog edit plus one command.
- Never let the advertised price and the charged price diverge silently.
- Apply an entitlement the moment the buyer returns, and be correct anyway if they close the tab.
- Receive no payment instrument data, ever.

**Non-Goals:**

- **Not** a tax, invoicing, or dunning system. PayPal sends the receipt; PayPal retries the failed
  renewal; PayPal handles the buyer's dispute. When PayPal gives up it sends
  `BILLING.SUBSCRIPTION.EXPIRED` and the account drops to free.
- **Not** proration. A mid-cycle plan change is a new subscription and a cancellation of the old
  one, both at PayPal. Proration is a revenue-recognition problem, and this product has no revenue
  yet to recognize.
- **Not** a second currency. USD only. `formatPrice` already takes a currency and the catalog
  already carries one; nothing here hard-codes USD, but nothing here tests another.
- **Not** enforcement of any entitlement beyond the resume allowance. `template_export` is granted
  as **data** for #27 to check. Nothing in this change reads it.
- **Not** the free plan's checkout. Free is the absence of a subscription, not a $0 one.

## Decisions

### The port is four methods, and one of them is the whole abstraction

```ts
export interface PaymentPort {
  createCheckout(request: CheckoutRequest): Promise<Checkout>;
  confirm(reference: string): Promise<PaymentEvent | null>;
  cancelSubscription(providerSubscriptionId: string): Promise<void>;
  readWebhook(
    raw: string,
    headers: Record<string, string>,
  ): Promise<PaymentEvent | null>;
}
```

`readWebhook` is where provider-agnosticism is won or lost. It takes the **raw body** and the
headers, verifies the signature, and returns a `PaymentEvent` — a closed domain union:

```ts
type PaymentEvent =
  | {
      kind: 'subscription_activated';
      event_id;
      owner_id;
      plan: PlanId;
      provider_subscription_id;
      current_period_end?;
    }
  | {
      kind: 'subscription_cancelled';
      event_id;
      owner_id;
      provider_subscription_id;
      effective_at?;
    }
  | { kind: 'subscription_ended'; event_id; owner_id; provider_subscription_id }
  | {
      kind: 'credits_purchased';
      event_id;
      owner_id;
      pack: PackId;
      credits: number;
      amount_cents;
    }
  | { kind: 'payment_refunded'; event_id; owner_id; provider_reference };
```

Nothing above is PayPal-shaped. `BILLING.SUBSCRIPTION.ACTIVATED`, `PAYMENT.CAPTURE.COMPLETED` and
their siblings are strings the adapter knows and the domain does not. A use-case
(`applyPaymentEvent`) switches on `kind` and writes state; it is the only place entitlement changes
are decided, and it is reached identically from the webhook and from the buyer's return.

Returning `null` is deliberate and means _"a valid event I do not act on"_ — `PAYMENT.SALE.COMPLETED`
on renewal, for instance. A provider fires dozens of event types; an adapter that threw on unknown
ones would turn PayPal's own noise into a retry storm against our webhook.

### `owner_id` rides in `custom_id`

PayPal's create-subscription and create-order bodies both accept `custom_id` (1–127 chars), echoed
back on the webhook. The uid goes there. This avoids the alternative — a pending-checkout table
mapping provider references to uids, written before the redirect and read after — which is a
second source of truth with its own orphan-row problem.

It also means the port never needs a "who is this" lookup, and it is the one field the adapter
requires a replacement provider to have. Every serious provider does (Stripe: `client_reference_id`
/ metadata).

### Two paths to the same state, both idempotent, neither trusted alone

The buyer approves on PayPal's domain and is redirected to `return_url`. Waiting for the webhook
before granting the plan means the buyer stares at a screen that still says "Free" for however long
PayPal takes. Granting only on return means a closed tab is a payment with no entitlement — the
worst failure this system can have.

So both run:

- **Return** — the SPA lands on `/billing/return`, posts the reference to `POST /billing/confirm`,
  and the server calls `confirm()`, which asks PayPal for the subscription/order state directly
  (capturing the order if it is approved-but-uncaptured). Synchronous, immediate feedback.
- **Webhook** — `POST /payments/webhook`, signature-verified, the durable path and the **only**
  source for lifecycle events nobody is present for: renewal, failure, cancellation from PayPal's
  own UI, expiry.

Both produce a `PaymentEvent` and both call `applyPaymentEvent`. Convergence is a Firestore
transaction over `payment_events/{event_id}`: create-if-absent, and if it already exists, do
nothing and return success. PayPal retries a non-2xx **25 times over 3 days**, so an
apply that is not idempotent is not a bug that stays small.

For the return path the `event_id` is derived from the provider reference plus the resulting state
(`sub:{id}:ACTIVE`), so the same activation arriving later by webhook collides with the record the
return already wrote. Two paths, one write.

### The webhook is the only unauthenticated route, and it says so

`POST /payments/webhook` cannot carry a Firebase session — PayPal has none. Its authorization is an
RSA-SHA256 signature over the exact raw body, verified via PayPal's
`/v1/notifications/verify-webhook-signature` with the stored `PAYPAL_WEBHOOK_ID`.

Two consequences the implementation must respect:

1. **Nothing may consume or re-serialize the body first.** Verification is over the bytes as sent;
   `JSON.parse` then `JSON.stringify` changes key order and spacing and fails the check. The route
   reads `c.req.text()` and parses only after verifying.
2. **The route is registered outside the auth middleware**, explicitly, not by an exclusion list
   that a later refactor can silently widen.

A request that fails verification is a **401 with no body and no `captureException`** — an
unauthenticated internet-facing endpoint that reports every bad signature to Sentry is a free
error-quota drain for anyone who finds it.

### The catalog grows a second kind, and entitlements split from advertising

```ts
export const PLANS = {
  free: {
    name: 'Free',
    price_cents: 0,
    cadence: 'month',
    limit: 3,
    grants: [],
  },
  starter: {
    name: 'Starter',
    price_cents: 2000,
    cadence: 'month',
    limit: 30,
    grants: ['template_export'],
  },
  pro: {
    name: 'Pro',
    price_cents: 5000,
    cadence: 'month',
    limit: 150,
    grants: ['template_export'],
  },
} as const;

export const PACKS = {
  single: { name: 'Single resume', price_cents: 200, credits: 1 },
} as const;
```

`grants` is machine-readable and `includes` is advertising, and they are deliberately not the same
list. #21 established that a plan "SHALL NOT name a feature that does not exist" — and
`template_export` does not exist until #27. Folding grants into `includes` would force a choice
between advertising vanity and having no way to record a decision already made. Separating them
keeps both: Starter _grants_ `template_export` in data, and _advertises_ only what ships today.

The rule this change adds is the inverse of #21's: a grant MAY precede its feature, but it MUST NOT
appear in `includes` until something reads it.

### Provider plan ids are configuration, and the price is verified against them

PayPal assigns plan ids (`P-5ML4271244454362WXNWU5NQ`). Putting them in the catalog would make
`libs/core` — the framework-free layer — carry a specific merchant account's identifiers, and would
make the sandbox catalog differ from the production one.

So they are env config, resolved at call time like every other credential (#12's rule):
`PAYPAL_PLAN_ID_STARTER`, `PAYPAL_PLAN_ID_PRO`. The mapping lives in the adapter.

That split creates the failure this design most wants to prevent: the page advertises $20 and the
provider charges $19, and nobody notices until a customer does. So **`createCheckout` fetches the
provider plan and refuses when its amount or currency differs from the catalog's**, with a message
naming both figures. It is one extra call on a rare, human-latency operation, and it makes the
divergence impossible to ship rather than merely unlikely.

`nx run api:sync-payment-plans` provisions from the catalog and prints the ids. It is idempotent —
it creates the product and plans if absent and `PATCH`es the price if it drifted — and it is a
command, not a startup hook: creating billing plans as a side effect of a cold start is how a
misconfigured preview deploy invents products in a live merchant account.

### Allowance first, then credits, in the transaction that already exists

```
reserve(uid):
  if count < planLimit(plan):        count += 1;      → { source: 'allowance' }
  else if credit_balance > 0:        credits -= 1;    → { source: 'credit' }
  else:                              null
release(r):  refund to r.source
```

`credit_balance` is a new field on the **existing** `usage/{uid}` document, not a new collection.
Both quantities are read and written in the one `runTransaction` the meter already runs, so
"allowance or credit" stays a single atomic decision — a separate credits document would make it
two, with a window where a user at their cap and holding one credit could spend it twice.

`normalize()` currently rebuilds the record on period roll, zeroing `count`. It must **carry
`credit_balance` across**, since credits do not expire. That is the one line where "never expires"
is actually implemented, and it gets its own test.

`Reservation` gains `source` so `release` refunds the right bucket. Releasing a credit-drawn
reservation into the allowance counter would hand the user a free run and lose the credit they paid
for.

### The enforced plan becomes a projection, not a field

Today `usage/{uid}.plan` is authoritative-by-default because nothing writes it. Once payment can
change it, an authoritative copy inside a per-period counter is a liability: the period roll
rebuilds that document, and a plan that survives only by being copied forward is a plan that will
eventually not be.

`subscriptions/{uid}` becomes the record of truth — `{ uid, plan, provider,
provider_subscription_id, status, current_period_end, cancel_at_period_end, updated_at }` — behind a
new `SubscriptionStore` port. `applyPaymentEvent` writes it; the meter reads it and stamps the
resulting plan onto the usage document within its transaction. Cancellation sets
`cancel_at_period_end` and leaves the plan intact until `subscription_ended` arrives, because
somebody who cancels on day 2 paid for day 30.

### `commit` is removed rather than emptied

`UsageMeter.commit` exists to call `BillingPort.reportUsage`. With the port gone it has no body.
Leaving it as a no-op leaves two call sites (`runs.ts`, `cover-letters.ts`) performing a ceremony
whose meaning has to be rediscovered by whoever reads it next. `reserve`/`release` already express
the whole lifecycle: a reservation is spent unless it is released.

## Risks / Trade-offs

- **Removing Stripe is irreversible-ish.** If PayPal proves inadequate globally, the Stripe adapter
  has to be rewritten rather than revived. Accepted: what is deleted is 25 lines of metered-usage
  reporting for a pricing model the product no longer has, that has never executed. The `PaymentPort`
  is the actual reusable asset, and a Stripe adapter behind it is a day's work.
- **PayPal's checkout leaves our domain.** The buyer approves at `paypal.com`, which costs
  conversion versus an inline card field. Accepted deliberately: the alternative is receiving card
  data, which changes this system's PCI position from "out of scope" to "in scope" for a product
  whose entire PII argument is that it holds less than it could.
- **Price verification adds a provider round-trip to checkout.** Accepted — checkout is
  human-paced and rare, and the failure it prevents is charging a price we did not advertise.
- **`custom_id` is a 127-character opaque field the buyer's provider echoes back.** A Firebase uid
  (28 chars) fits with room. It is not secret, and it is a pseudonymous account identifier — the
  same identifier already permitted to leave the runtime under #24.
- **A missed webhook is a wrong entitlement.** If PayPal exhausts its 25 retries the account keeps
  a plan it stopped paying for, or loses one it paid for. Mitigated by the return path covering
  every buyer-present case, and by `GET /usage` reconciling: when a subscription record is past
  `current_period_end`, the API re-reads it from the provider before answering. A reconciliation
  sweep is the fuller answer and belongs with retention (#26), which is already writing scheduled
  work.
- **Sandbox and live differ in plan ids and webhook id.** A preview deploy pointed at live
  credentials could create real subscriptions. Mitigated by the environment being non-secret config
  that defaults to `sandbox`, and by the sync command being manual.

## Alternatives considered

- **Keep Stripe, add PayPal beside it.** Rejected: two payment abstractions, one of which has never
  run, and no answer to which owns `usage.plan`. The roadmap's one-owner-per-capability rule exists
  for exactly this.
- **PayPal's `@paypal/paypal-server-sdk`.** Rejected: it does not cover the Subscriptions API at
  all, so recurring — the larger half — would be raw HTTP regardless. One transport for both beats
  an SDK for the smaller half plus HTTP for the bigger.
- **A `pending_checkouts` collection instead of `custom_id`.** Rejected: a second source of truth,
  orphan rows from abandoned checkouts, and a lookup that fails exactly when the webhook arrives
  before the redirect.
- **Credits as their own collection.** Rejected: it splits the reserve decision across two
  documents and reintroduces the race the transaction exists to close.
- **Granting entitlements only on webhook.** Rejected: correct, and it shows the buyer "Free" for
  seconds-to-minutes after they paid.
- **Storing provider plan ids in the catalog.** Rejected: puts one merchant account's identifiers
  in the framework-free domain layer and makes sandbox and production need different code.
