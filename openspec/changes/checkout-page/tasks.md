## 1. The port gains an in-page route

- [x] 1.1 Document on `Checkout.reference` in `libs/core/src/lib/ports/payments.ts` that it is
      completable in-page as well as echoed back on return, so the dual-route contract is stated
      where implementers read it. (No field is added — verified: the port already returns both.)
- [x] 1.2 Assert in a test that the port's types name no provider, no provider identifier format,
      and no provider field name (extends the existing provider-neutrality test).
- [x] 1.3 Lock the adapter's dual-route behavior with a test: a subscription checkout and a
      credits checkout each return a non-empty `reference` AND an `approval_url`. This is the
      regression guard the spec requires; the adapter itself needs no change.
- [x] 1.4 Confirm `POST /billing/checkout` returns both fields to the browser (it returns the
      whole `Checkout`); add a route test asserting it, so a future response narrowing is caught.

## 2. `libs/ui-billing`

- [x] 2.1 Generate the library with the Nx React generator; tag it so boundaries permit
      `apps/web` and `apps/marketing` to import it, and permit it to import `libs/core` and
      `libs/ui-tokens` only.
- [x] 2.2 Add a boundary test/lint assertion that the library imports no application, no payment
      SDK, no router, and no data-fetching client.
- [x] 2.3 Implement `OrderSummary` with the subscription shape: plan name, term, per-month rate,
      and the amount billed on the term, both figures at the same visual weight.
- [x] 2.4 Implement the on-demand shape: quantity, unit price, derived total.
- [x] 2.5 Own the quantity control and its recalculation inside the component; report the current
      quantity to the caller and report out-of-range quantities as not purchasable.
- [x] 2.6 Make the action a slot supplied by the caller.
- [x] 2.7 Test: every figure derives from the catalog; the component accepts no price, total,
      saving, or currency string as input.
- [x] 2.8 Test: a catalog price change moves the rendered figures, and no rendered figure
      contradicts the catalog.

## 3. The `/checkout` page

- [x] 3.1 Add the route in `apps/web` and read the selection through the existing
      `parseCheckoutIntent`. Do not write a second parser.
- [x] 3.2 Compose `OrderSummary`; keep quantity arithmetic and catalog lookups out of the page.
- [x] 3.3 Handle no-selection: render nothing selected, offer a route to `/plans`, report no error.
- [x] 3.4 Test the link cases end to end — plan with term, plan without term (default applies),
      credits, unknown id, retired plan, term the plan does not offer, plan and credits together,
      out-of-range quantity.
- [x] 3.5 Test that a parameter naming a price, total, or discount changes neither what is
      displayed nor what is charged.
- [x] 3.6 Test that editing the link to a different plan reprices entirely from the catalog.
- [x] 3.7 Assert the page's source contains no quantity arithmetic and no catalog price lookup.

## 4. Payment in the page

- [x] 4.1 Render containers for the provider's hosted card fields and mount the provider SDK into
      them. Define no input for a card number, expiry, or security code.
- [x] 4.2 Render the provider's branded control below the card fields, covering subscriptions,
      one-time credits, and on-demand.
- [x] 4.3 Keep `approval_url` wired as the fallback route.
- [x] 4.4 Treat the client completion callback as a display signal only; confirm server-side
      before anything is granted.
- [x] 4.5 Test: the page defines no card input and no handler that reads one.
- [x] 4.6 Test: no request, log line, or span produced by a completed card payment carries a card
      number, expiry, security code, payer name, or payer contact.
- [x] 4.7 Test: a completion signal with no corresponding verified provider event changes no plan,
      credit balance, subscription record, or purchase record.
- [x] 4.8 Test: beginning in the page and finishing on the provider's site charges once
      (`event_id` convergence, per the existing idempotency rule). Already covered by
      `apps/api/src/payments/apply.spec.ts` — "converges when the return path and the webhook
      describe one outcome", which asserts a single purchase record. No new test needed.

## 5. Route the buyer here

- [x] 5.1 Point the `/plans` buttons at `/checkout?...` instead of starting a checkout directly.
- [x] 5.2 Confirm `/plans` still starts no checkout from a URL — a link selects, a person spends.
- [x] 5.3 Update docs describing the redirect-only flow. (Checked: `apps/api/README.md` does not
      describe it — the only live mention was the ROADMAP entry, corrected there. `.env.example`
      and both CI build blocks gained `VITE_PAYPAL_CLIENT_ID`.)

## 6. Validate

- [x] 6.1 `openspec validate checkout-page --strict` passes.
- [x] 6.2 `pnpm nx affected -t lint typecheck test build` passes.
- [x] 6.3 Re-check that ROADMAP `#` values still equal every `.openspec.yaml` `order:` after any
      further insertion.
