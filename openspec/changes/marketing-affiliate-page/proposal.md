# marketing-affiliate-page

## Why

The product has no distribution channel other than whoever finds the front page.
An affiliate programme is the cheapest one available to it: career coaches,
bootcamp operators, CV writers and job-search newsletters already have exactly
the audience this product is for, and they will only carry it if the terms are
written down somewhere they can read before they commit.

There is nowhere to read them. There is no affiliate page, no menu entry, and no
statement of what a referral is worth.

## What Changes

- **A new page, `/affiliates`**, and an **Affiliates entry in the primary menu**
  on every page, plus a footer link.

- **The terms, stated exactly**: a **60-day attribution window**. Someone who
  subscribes within 60 days of following an affiliate's link earns that affiliate
  **20% of everything they pay, for as long as they keep paying**. Someone who
  subscribes after the window has closed earns **5%**.

- **The worked example is generated from the plan catalog**, not typed. The page
  shows what 20% and 5% of a real plan actually come to, and it derives both from
  `PLANS` the same way the pricing grid does — so a price change moves the
  affiliate example with it and the two pages can never quote different money.

- **The page states that billing is not enabled yet.** The pricing page already
  says every account currently runs on the free allowance and nothing is charged.
  A programme promising a percentage of payments, on a product that is not taking
  payments, has to say so in its own words rather than let a reader find out
  after they have written a newsletter about it.

- **Applications are by email**, reviewed by hand. The page promises no
  dashboard, no self-serve link generator and no real-time stats, because none of
  those exist.

## Non-goals

- **No affiliate system is built.** No tracking, no cookie, no referral
  parameter, no partner accounts, no payout automation, no schema. This change is
  one static page describing an arrangement that is currently operated by hand.
  Building the machinery is a separate change against the application, and it
  will need its own capability.

- **No change to the plan catalog, the meter or the payment adapter.** The page
  reads `PLANS` to compute an illustration; it writes nothing and enforces
  nothing.

- **No affiliate-specific pricing, coupons or discount codes.** The commission
  comes out of the operator's side; the buyer pays the advertised price.

## Impact

- **Affected specs:** `marketing-site` (MODIFIED — the commercial surface gains
  the programme page and the obligation that its figures derive from the
  catalog).

- **Affected code:** `apps/marketing` only — one new page, the shared nav, the
  footer data, a renderer, the Vite input map, `sitemap.xml`, and tests.

- **Cost:** **Zero LLM spend.**

- **PII:** **None.** The page is static, session-free and formless like the rest
  of the commercial origin. Applications arrive as email to a mailbox outside
  this system; no applicant data is collected, stored or processed by the
  product.

## Open questions for the owner

Stated rather than invented, because these are commitments about money:

1. **The mailbox.** The page uses `affiliates@resumegraph.io`. It must exist and
   be monitored before the page ships.
2. **Payout mechanics.** The page says commission is paid monthly in arrears by
   PayPal and that a refunded payment reverses its commission. It states **no
   minimum payout threshold and no payment schedule beyond "monthly"**, because
   neither is decided anywhere in this repo. Both belong in the terms before an
   affiliate relies on them.
3. **What earns commission.** The page says "what they pay", which covers
   subscriptions and one-time credits alike. If credits are meant to be excluded,
   that has to be said explicitly.
4. **Attribution mechanism.** A 60-day window implies storage — a cookie, a
   referral parameter carried into signup, or both — and none of it exists yet.
   Until it does, the window is a promise operated manually.
5. **Review.** As with the other legal-adjacent pages, this is a drafted starting
   point and has not been reviewed by a lawyer.
