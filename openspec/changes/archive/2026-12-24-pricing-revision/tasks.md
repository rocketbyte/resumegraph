# pricing-revision — tasks

## 0. Before building

- [ ] 0.1 Confirm the Sonnet 5 price in the Anthropic console (Cost page) against
      `docs/unit-economics.md` §1. If it differs from $3 / $15, re-run §3's tables and revisit the
      Pro allowance before continuing. (docs)

## 1. Catalog (`libs/core`)

- [x] 1.1 `PLANS.pro`: `limit` 100, `translations` 100; terms quarterly
      `{ per_month_cents: 2395, billed_cents: 7185 }`, annual
      `{ per_month_cents: 1995, billed_cents: 23940 }`; `price_cents` (the default term's rate) 2395. Monthly and `source_additions` unchanged. (libs/core)
- [x] 1.2 Allowance figures as parameters: the catalog's `includes` are filled from `limit`,
      `source_additions` and `translations` rather than typed; add a test that every plan's
      inclusions state the numbers the meter enforces. (libs/core)
- [x] 1.3 `CREDITS`: replace `unit_price_cents` with `bands`
      (`[{ from: 10, unit_price_cents: 70 }, { from: 25, unit_price_cents: 60 },
{ from: 60, unit_price_cents: 50 }]`); keep `min_quantity` 10 and `max_quantity` 500. Add
      `creditUnitPriceCents(quantity)`. (libs/core)
- [x] 1.4 `creditsAmountCents(quantity)`: band product, capped by every larger band's smallest
      amount. Tests: each band's edge, the capped range (22–24, 50–59), and monotonic over
      10–500. (libs/core)
- [x] 1.5 `creditBreakEvenQuantity`: the smallest quantity whose amount reaches the term's monthly
      price, scanning with `creditsAmountCents`. Update `plans.spec.ts` and
      `billing/lifecycle.spec.ts` for the new amounts. (libs/core)
- [x] 1.6 A helper for the on-demand surface: the larger quantity that costs the same as or less
      than a given one, or none. Tested. (libs/core)

## 2. Web (`apps/web`, `libs/ui-billing`)

- [x] 2.1 `plan_*_include_*` messages in `en.json` and `es.json`: allowance figures become
      `{count}` parameters filled from the catalog; the renderer passes them. (apps/web)
- [x] 2.2 `OnDemand`: show the band table, the applied unit price and the total from
      `creditsAmountCents`; when a larger quantity costs the same, say so and offer to select
      it. Keyboard behaviour unchanged. New messages in both locales. (apps/web)
- [x] 2.3 `OrderSummary` credit line shows the applied unit price and the catalog amount; update
      `order-summary.spec.tsx`. (libs/ui-billing)
- [x] 2.4 Update `Checkout.spec.tsx`, `Plans`/`Upgrade` specs and any spec asserting $22.95,
      $20.95, $0.39 or 150/200; run `pnpm exec tsc -b apps/web/tsconfig.spec.json`. (apps/web)

## 3. API (`apps/api`)

- [x] 3.1 Confirm credit orders price through `creditsAmountCents` only, and that checkout still
      refuses a provider price that differs from the catalog, now for the new term prices. Update
      `routes/billing.spec.ts`, `payments/apply.spec.ts`, `adapters/paypal/payments.spec.ts` for
      the new amounts. (apps/api)

## 4. Marketing (`apps/marketing`)

- [x] 4.1 Pricing grid and its structured data (offers) read the new terms; the on-demand card
      shows the band prices instead of one unit price. Update `render.spec.ts`. (apps/marketing)
- [x] 4.2 `AFFILIATE`: rates keyed by purchase (monthly 30, quarterly/annual 20, credits 25),
      `months: 12`, `withinDays: 60`, payout conditions (net of refunds, 30-day hold, monthly,
      $50 minimum, paid purchases only, no self-referral or brand bidding). Remove the 5%
      after-window tier. The headline reads the best rate from the list; the worked example
      states the 12-month total from `PLANS`. Both locales. (apps/marketing)
- [x] 4.3 Tests: no copy says "for the life of the subscription"; every rate and condition
      appears; the example follows a catalog price change. Check `terms/` and `privacy/` for any
      stated price or commission. (apps/marketing)

## 5. Release

- [x] 5.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web marketing ui-billing`,
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`, `pnpm nx format:check`. (workspace)
- [ ] 5.2 With the production PayPal credentials, run `pnpm nx run api:sync-payment-plans`. It
      PATCHes the Pro quarterly and annual plans to $71.85 and $239.40; plan ids are unchanged,
      so no configuration moves. Run it immediately before the deploy: between the two, checkout
      for those two terms is refused (price mismatch) rather than mischarged. (apps/api)
- [ ] 5.3 Deploy; check the plans page, checkout for each term and a credit purchase of 10, 22
      and 60 in production against the tables in the proposal. (workspace)
- [ ] 5.4 `docs/unit-economics.md`: mark §6 and §7 applied, with the date. `openspec/ROADMAP.md`
      status to ✅. (docs)
