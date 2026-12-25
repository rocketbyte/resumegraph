# checkout-page

## Why

The product can be priced but not paid for in place. `plans-pricing-page` (#50) ends at a
button that hands the buyer to the provider's own domain and hopes they come back:
`PaymentPort.startCheckout` returns `{ reference, approval_url }`, and `approval_url` is a
redirect. Everything the buyer needs to check before spending money — which plan, which term,
what is actually billed today, how many credits — is on the page they are leaving, and the
page they arrive at is not ours to compose.

That redirect also makes the one purchase this catalog is built around awkward to complete.
On-demand credits are priced per unit and chosen by quantity, so the buyer's last question is
"how many, and what does that cost" — a question answerable only by going back. There is no
surface on which a selection can be reviewed, adjusted, and paid for in one place.

## What Changes

- **A dedicated `/checkout` page** whose selection comes from the URL and whose price comes
  from the catalog. The page reads `?plan=<id>&term=<term>` or `?credits=<n>` through the
  existing `parseCheckoutIntent`, which already refuses stale, retired, ambiguous and
  out-of-range links by resolving them to no selection.

- **No amount is ever encoded in the URL.** The link names _what_ is being bought; the server
  derives _how much_ from the catalog on every request. This is what makes a hand-edited link
  harmless — editing `plan=pro` to `plan=starter` selects a different catalog entry at its own
  real price, and there is no field in which a price can be named at all. The parameters stay
  plain and readable: they are a shareable product link, they appear in support tickets and
  logs, and obscuring them with base64 would remove that legibility while adding no integrity,
  since anything a client can encode a client can re-encode.

- **A new library, `libs/ui-billing`, introduced here**, holding the presentation of a
  selection: `OrderSummary` renders either a plan (name, term, per-month rate, and the amount
  actually billed today) or an on-demand purchase (quantity, unit price, and a derived total),
  with the quantity editable in place and the total recomputed from the catalog as it changes.
  The checkout page composes it and owns none of that markup, so the page is left with one
  responsibility: turning a confirmed selection into a payment.

- **Payment is taken in the page, on provider-hosted fields.** Card entry is rendered as the
  provider's own iframed fields — the app never sees, holds, or transmits a card number — with
  the provider's branded button offered below as an alternative route. Both routes cover all
  three item shapes: a subscription on any offered term, a one-time credit purchase, and the
  on-demand quantity.

- **`PaymentPort` is unchanged.** `Checkout` already carries the provider `reference` alongside
  `approval_url`, and the checkout route already returns both to the browser — the reference is
  the provider's subscription or order identifier, which is exactly what an in-page SDK
  completes against. What was missing was a surface that used it, not a field. This change makes
  that dual-route guarantee **normative** in the `payments` spec, so a future adapter cannot
  quietly return only a redirect and break in-page checkout.

## Capabilities

### New Capabilities

- `checkout`: the `/checkout` surface — how a selection is read from a link, how it is shown
  back to the buyer before they spend, how an on-demand quantity is adjusted and repriced, and
  what the page does when a link names nothing buyable.
- `billing-components`: `libs/ui-billing` and the presentation of a priced selection, shared by
  every surface that shows one. Introduced here and extended by `billing-components-lib`, which
  moves the plan card in beside it.

### Modified Capabilities

- `payments`: the checkout contract stops being redirect-only. `startCheckout` SHALL return a
  reference the buyer can complete against in the page, card data SHALL be entered only in
  provider-hosted frames, and the existing rules — the account identifier as the only account
  data sent, the price checked against the catalog before a checkout starts, events normalized
  into the closed domain set — are unchanged and continue to bind the in-page route.

## Impact

- **Ordering.** This change introduces `libs/ui-billing`, which `billing-components-lib`
  consumes, so it takes **#51** and `billing-components-lib` moves to **#52**;
  `editor-floating-rail`, `resume-preview-redesign` and `dark-mode-tokens` shift to #53–#55.
  `billing-components-lib` keeps ownership of the plan **card** and adds it to the library this
  change creates.
- **Adapter ownership.** The PayPal adapter and `PaymentPort` remain owned by
  `payments-checkout` (#25); this change modifies that port and that adapter and introduces no
  second payment adapter.
- **Code.** New `libs/ui-billing`. New `/checkout` route in `apps/web`. `libs/core`:
  `PaymentPort.Checkout` gains a field; `parseCheckoutIntent` is reused unchanged.
  `apps/api`: the checkout route returns the new reference; the PayPal adapter creates orders
  and subscriptions for in-page completion.
- **Payment data.** The product does not become a processor of payment data. Card fields are
  provider-origin frames; no primary account number, expiry, security code, payer name or payer
  contact enters the app's DOM, its requests, its logs, or its traces. The account uid remains
  the only account data sent to the provider.
- **PII.** No resume text, interview answer, or profile name is read, sent, or stored by this
  change. It introduces no new stored personal data and therefore no new retention or deletion
  obligation; the subscription and purchase records it causes are the ones
  `payments-checkout` (#25) already owns, deleted by `pii-retention-deletion` (#28).
- **Spend.** Zero LLM spend. No model is called on this path.
