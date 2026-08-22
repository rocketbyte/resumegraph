## Context

`payments-checkout` (#25) built a complete, provider-neutral payment path: a `PaymentPort`
that names no provider, a PayPal adapter that creates subscriptions and orders, a webhook whose
authorization is a signature over the exact bytes received, and a rule that a checkout refuses
to start when the provider's price differs from the advertised one. What it did not build is a
surface. `startCheckout` returns `{ reference, approval_url }` and the app follows the URL, so
the buyer's last view of what they are buying is the page they leave.

`plans-pricing-page` (#50) then deliberately removed the one thing that could have stood in for
that surface: it deleted "a URL that starts a checkout", on the grounds that a link must select
and highlight, never spend. That decision is kept here and is the reason this page exists —
`/checkout` is where a selection becomes a payment, by a human pressing a button on a page that
shows them the number first.

Two constraints from the existing system bind everything below. `parseCheckoutIntent` already
turns untrusted URL parameters into at most one catalog entry and resolves everything ambiguous
to no selection. And the cross-cutting money rule states that the product never becomes a
processor of payment data — no instrument, no payer name, no payer contact.

## Goals / Non-Goals

**Goals:**

- One page at `/checkout` that shows what is being bought, at what price, before it is bought.
- Every amount derived from the catalog on the server. No amount in the URL, a request body, or
  a client-supplied field.
- On-demand quantity adjustable on the page, repriced from the catalog as it changes.
- Card entry that never places card data in the app's DOM, requests, logs, or traces.
- One page responsibility — turning a confirmed selection into a payment — with the
  presentation of that selection owned by a component the page composes.

**Non-Goals:**

- A second payment provider. The port stays neutral; one adapter still implements it.
- Storing anything about a payment instrument, ever, in any form, including a masked one.
- Replacing the redirect route. It remains as a fallback and for providers or contexts where
  in-page completion is unavailable.
- Moving the plan **card** into `libs/ui-billing`. That is `billing-components-lib` (#52).
- Changing which plans exist, what they cost, or how usage is metered.

## Decisions

### 1. The URL names the item; the server names the price

`?plan=<id>&term=<term>` and `?credits=<n>`, parsed by the existing `parseCheckoutIntent`,
which returns a `CheckoutItem` carrying a catalog id, a term, or a quantity — and no amount.
The page renders prices by looking the item up in the catalog, and the API re-derives the
amount independently when the checkout starts. The client's copy of the price is display only
and is never sent.

_Alternatives considered._ **Base64-encoding the parameters** was requested and is rejected: it
is an encoding, not a signature, so anything a client can decode it can edit and re-encode. It
would spend the legibility of a link that appears in shared URLs, support tickets and server
logs, and buy nothing — the property that makes a hand-edited link harmless is that no price
can be named in it at all, which is already true. **A hash of the selection** cannot be
reversed to recover what was selected without a server-side table of pending checkouts, which
`payments` explicitly rejects ("an incoming event resolves to an account without a server-side
lookup table of pending checkouts"). **A signed intent token** (HMAC, short TTL, uid-bound)
does give real tamper-evidence and expiry, and is the correct mechanism if a future
requirement needs a link that only one account may open or that stops working after an
interval. It is not adopted now because it buys neither of those properties for the threat that
exists — a buyer editing their own link to select a cheaper plan simply gets that plan at its
real price — and it would break the shareable deep links the commercial site relies on.

### 2. A tampered link is a _selection_ problem, never a _pricing_ problem

The security argument is structural rather than cryptographic, and it holds only while the
amount is absent from every client-controlled surface. Three places enforce it: the URL carries
no amount, `CheckoutItem`'s credit branch carries a quantity and no amount, and the adapter
already asserts the provider's price equals the catalog's before a checkout starts. This design
adds no fourth place where a client can name a number, which is why the reviewable invariant is
stated as a requirement rather than left as a property of the parser.

### 3. `OrderSummary` lives in a library, not in the page

The page's job is to take a payment. What a selection _looks like_ is presentation shared with
every other surface that shows a priced selection, so it goes in `libs/ui-billing` behind one
component with two shapes: a plan (name, term, per-month rate, and the amount billed today) and
an on-demand purchase (quantity, unit price, derived total). The quantity control and its
recalculation live with the on-demand shape, not in the page, so the page holds no arithmetic
and no catalog lookup of its own.

The library is introduced here rather than by `billing-components-lib` (#52) so the checkout
page is not blocked on a change that is still planned. #52 then adds the plan card beside the
summary; both are presentation over one catalog, which is the reason #52 exists.

_Alternative considered._ Putting `OrderSummary` in `apps/web` and moving it later. Rejected:
it would put the same pricing rules in two places for however long "later" lasts, which is
precisely the failure #52 was written to end.

### 4. Card fields are provider-origin frames; the app renders a container

The default payment UI is the provider's own hosted card fields, each an iframe served from the
provider's origin. The app renders empty containers and mounts the provider's SDK into them; it
never renders an `input` for a card number, never reads one, and never receives one. The
provider's branded button sits below as an alternative route.

**Card fields cover one-time purchases only, and this is the provider's constraint rather than a
choice.** Verified against `@paypal/paypal-js` types: `PayPalCardFieldsComponentOptions` is
`createOrder` XOR `createVaultSetupToken`, and `CardFieldsOnApproveData` carries an `orderID` —
card fields complete _orders_. Subscriptions by card would require the vault flow (setup token →
payment token → subscription created against that token), a server-side path this product does
not have and which is its own change. `PayPalButtons` accepts both `createOrder` and
`createSubscription`, so the branded control covers every shape, including card entry inside the
provider's own flow.

The rule that follows is therefore: **present card fields only for shapes they can actually
complete.** Rendering them for a subscription would offer a payment method that fails on
submission, which is worse than not offering it. Completion is confirmed **server-side** — the client telling the page it
succeeded is a hint to update the UI, never the basis for granting entitlement, which continues
to flow only from a normalized payment event.

This is a change of _posture_ and must be stated as one: the cross-cutting money rule says the
buyer approves on the provider's own domain. With hosted fields the buyer still enters card
data only into the provider's own frames — the app's compliance position is unchanged in
substance — but the frames are now composed into our page, so the rule is restated in
`payments` rather than silently reinterpreted.

### 5. The port already supports in-page completion; the spec makes that a guarantee

No port change is required, and this was checked against the code rather than assumed.
`Checkout` already returns `{ reference, approval_url }`, the PayPal adapter sets `reference`
to the subscription id on the subscription branch and the order id on the credits branch, and
`POST /billing/checkout` already returns the whole object to the browser. Those are precisely
the identifiers an in-page SDK completes against, so the capability was present and merely
unused.

The correction this change makes is therefore to the **spec, not the port**: the dual-route
property is today an accident of the adapter's implementation, and a future adapter returning
only a redirect would break in-page checkout without failing a single test. The `payments`
requirement below turns it into a guarantee. The field stays neutral — the port documents that
a reference exists and is completable, never that it is a PayPal order id.

### 6. Nothing buyable in the link is a normal state, not an error

`parseCheckoutIntent` returns `null` for a retired plan, an unknown id, both a plan and a
quantity, or an out-of-range quantity. The page treats that as "nothing selected" and sends the
buyer to `/plans` to choose, with no error tone: a stale link is an ordinary event, and an
out-of-range quantity is refused rather than clamped, because clamping would start a checkout
for an amount nobody named.

## Risks / Trade-offs

- **Composing provider frames into our page changes the compliance conversation, even though
  card data still never touches the app.** → The requirement is written so that the app renders
  _containers_, never card inputs, and states that no primary account number, expiry, security
  code, payer name, or payer contact may enter the app's DOM, requests, logs, or traces. A
  scenario asserts the app defines no card input.
- **A client that reports success it did not achieve.** → Entitlement is granted only by a
  normalized payment event from the verified server-side path. The client's completion callback
  updates the interface and nothing else.
- **The in-page route silently failing for a subset of buyers** (blocked frames, unsupported
  context). → `approval_url` is retained as a fallback route rather than deleted, and the
  branded button is always present.
- **Double-charging across the two routes** — a buyer who starts in-page and finishes on the
  provider's site. → Unchanged from #25: `event_id` is derived so the same outcome reached by
  two paths produces the same id, and whichever lands second changes nothing.
- **`libs/ui-billing` introduced by one change and extended by another can drift into two
  owners.** → The ROADMAP ownership table names `checkout-page` (51) as the library's owner and
  `billing-components-lib` (52) as the change that adds the card, so the split is recorded where
  overlap is reconciled.

## Migration Plan

1. `libs/core` — add the reference field to `Checkout`. Additive; the redirect route keeps
   working unchanged.
2. `libs/ui-billing` — new library with `OrderSummary`, tagged so Nx boundaries allow
   `apps/web` and `apps/marketing` to import it and it to import `libs/core` + `libs/ui-tokens`
   only.
3. `apps/api` — the PayPal adapter returns the reference; the checkout route passes it through.
4. `apps/web` — the `/checkout` route, composing `OrderSummary` and the payment element.
5. `/plans` buttons navigate to `/checkout?...` instead of starting a checkout directly.

Rollback is per-step and the redirect path is never removed, so reverting step 4 leaves a
working purchase flow.

## Open Questions

- Whether the branded button should be offered _above_ the card fields for buyers who have
  previously paid that way. Deferred: it is a conversion question, answerable with data this
  change will produce, and it changes no requirement here.
