# pricing-revision

## Why

The prices were set before anything was measured. `docs/unit-economics.md` now measures what
every action costs to serve (a tailoring is $0.15 with a cold cache on a long resume, $0.11
warm) and what each plan earns after payment fees, model calls and infrastructure. Three
problems follow from it:

- **Pro can lose money.** At 150 tailorings and 200 translations a month, a Pro account that
  uses its whole allowance costs $24.77 to serve. The quarterly term keeps $21.99 after fees and
  the annual term $20.18, so both lose money on that account (−$2.78 and −$4.59 a month).
- **Credits barely pay for themselves.** At $0.39 a credit (a tailoring and its cover letter,
  $0.19 to serve), PayPal's fixed $0.49 fee takes 16% of the smallest purchase and leaves
  $0.14 a credit. $0.39 is also far below what the market charges for a tailored application.
- **The affiliate terms cannot be afforded.** The affiliate page promises 30% of everything a
  referral pays for the life of the subscription. At today's prices that loses money on every
  Pro term once a referral uses most of the allowance, and leaves $0.02 a credit.

## What Changes

- **Pro keeps its monthly price and gets a smaller allowance**, still far beyond a job search:

  | Pro                                    | Today            | After                           |
  | -------------------------------------- | ---------------- | ------------------------------- |
  | Tailorings or cover letters a month    | 150              | **100**                         |
  | Translations a month                   | 200              | **100**                         |
  | Additions to the global resume a month | 150              | 150 (unchanged: they cost ≈ $0) |
  | Monthly                                | $29.95           | $29.95 (unchanged)              |
  | Quarterly, per month (billed)          | $22.95 ($68.85)  | **$23.95 ($71.85)**             |
  | Annual, per month (billed)             | $20.95 ($251.40) | **$19.95 ($239.40)**            |

  Every term is then profitable even for an account that uses all of it (+$12.26 monthly,
  +$6.79 quarterly, +$3.05 annual, cold prices), and annual reads as the clear best deal: a third
  below monthly.

- **Credits are priced by volume.** The buyer still names a quantity (10–500) on the same
  slider; the unit price falls as the quantity grows:

  | Quantity | Unit price | e.g.          |
  | -------- | ---------- | ------------- |
  | 10–24    | $0.70      | 10 for $7.00  |
  | 25–59    | $0.60      | 25 for $15.00 |
  | 60–500   | $0.50      | 60 for $30.00 |

  **No quantity costs more than a larger one.** Where a quantity at its band's price would cost
  more than the next band's minimum (22 × $0.70 = $15.40 > 25 × $0.60 = $15.00), it is charged
  the lower amount and the page offers the larger quantity for that price. Margins: 57–63%.

- **The affiliate terms are rated by what was bought and capped at 12 months:**

  | The referral buys        | Commission | Paid on                              |
  | ------------------------ | ---------- | ------------------------------------ |
  | Pro, monthly             | 30%        | each payment in the first 12 months  |
  | Pro, quarterly or annual | 20%        | payments in the first 12 months      |
  | Credits                  | 25%        | each purchase in the first 12 months |

  A purchase counts when it is made within 60 days of the referral first following the link;
  the 5% tier after day 60 is withdrawn. Commission is paid on money kept (net of refunds and
  chargebacks), held 30 days, paid monthly from $50, for paid conversions only, never for
  self-referral or brand bidding.

- **Allowance figures in copy come from the catalog.** "150 matched resumes…" is typed today in
  the catalog's `includes` and again in both web message files. Every allowance figure a surface
  shows is rendered from the number the meter enforces, in every locale, so the next allowance
  change cannot leave a surface advertising the old one.

- **The provider is repriced by the existing command.** `pnpm nx run api:sync-payment-plans`
  already PATCHes a provider plan whose price drifted from the catalog; provider plan ids do not
  change.

## Non-goals

- **No affiliate system.** No tracking, referral codes, partner accounts or payout automation.
  The programme stays operated by hand; this change only restates its terms.
- **No change to Free or to the retired Starter plan.** Free stays 1 tailoring or cover letter,
  5 translations, 5 global-resume additions. Starter holders keep what they have.
- **No change of payment provider.** A merchant of record is discussed in
  `docs/unit-economics.md`; it is a separate decision.
- **No cost optimisation of the pipeline.** Shortening the writer's output would lower every
  figure here; that trades quality for cost and is measured separately.
- **No refund or credit adjustment for purchases already made.** Credits bought at $0.39 keep
  their value and never expire.

## Impact

- **Affected specs (all MODIFIED):**
  - `billing-plans` — credits are priced by volume band; allowance figures in copy are rendered
    from the catalog.
  - `plan-selection` — the on-demand option shows the band price and offers the larger quantity
    when it costs the same or less.
  - `usage-metering` — the Pro translation allowance is 100.
  - `marketing-site` — the affiliate terms.
- **Affected code:**
  - `libs/core` — `PLANS.pro` (limit, translations, quarterly and annual terms, default-term
    price, includes), `CREDITS` (bands), `creditsAmountCents`, `creditBreakEvenQuantity`, specs.
  - `libs/ui-billing` — the order summary's credit line.
  - `apps/web` — the on-demand option, checkout, the plan inclusion messages in `en.json` and
    `es.json`, specs.
  - `apps/api` — nothing in behaviour: credit orders already price through `creditsAmountCents`
    and checkout already refuses a provider price that differs from the catalog. Specs that
    assert today's amounts are updated.
  - `apps/marketing` — the pricing grid and its structured data, the on-demand card, the
    affiliate terms (`AFFILIATE`, both locales), specs.
  - `docs/unit-economics.md` — marked applied.
- **Provider:** `sync-payment-plans` updates the Pro quarterly and annual PayPal plans. PayPal
  applies a plan's new price to subscriptions already on it at their next billing cycle, after
  notifying them; today the only subscription is the owner's (Pro monthly, unchanged).
- **Existing subscribers:** the new allowance applies to every Pro account from its next usage
  period. The only Pro account is the owner's.
- **Cost:** zero LLM spend. The change lowers the most a Pro account can cost from $24.77 to
  $16.16 a month (cold prices).
- **PII:** none. No personal data is read, stored or changed.
- **Adapter ownership:** unchanged. The PayPal `PaymentPort` adapter stays owned by
  `payments-checkout` (#25); this change only reprices through its existing command.
