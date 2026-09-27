# pricing-revision — design

## Context

The numbers come from `docs/unit-economics.md` (measured 2026-09-26 on the longest real resume
in production, priced at an assumed $3 / $15 per million Sonnet 5 tokens). This change sets
prices; it does not remeasure them.

## Decisions

### Lower the Pro allowance rather than raise the Pro price

$29.95 a month already sits mid-market (Jobscan about $50, Teal+ and Rezi about $29). What makes
Pro lose money is the ceiling, not the price: 150 tailorings is several times a real job search.
At 100 tailorings and 100 translations the worst case (everything used, cold cache, long
resume) is $16.16 a month, under what every term keeps after fees ($19.21 annual is the lowest).

Global-resume additions stay at 150: when the matching rules settle every entry, as they did in
the measurement, an addition makes no model call.

### Move quarterly up and annual down by $1

Quarterly at $23.95 and annual at $19.95 keep a clear ladder (monthly → a fifth off → a third
off). Annual is paid a year in advance, so its lower price is the one that earns cash earliest;
quarterly carried the thinnest margin at full use and moves up.

### Credits: volume bands on the existing slider, not fixed packs

`plans-pricing-page` (#50) deliberately replaced bundles with "a buyer names a number". Bands
keep that: the slider, its bounds (10–500) and the refusal rules are unchanged; only the unit
price depends on the quantity.

```ts
CREDITS.bands = [
  { from: 10, unit_price_cents: 70 },
  { from: 25, unit_price_cents: 60 },
  { from: 60, unit_price_cents: 50 },
];
```

`creditsAmountCents(quantity)` stays the only place the arithmetic lives:

```
amount(q) = min( q × unit(q),  min over every band b above q's band of  b.from × b.unit )
```

The second term is what guarantees **a smaller quantity never costs more than a larger one**
(22 credits cost $15.00, not $15.40). A pure function over the catalog, testable exhaustively
over 10–500.

`creditBreakEvenQuantity` becomes the smallest quantity whose amount reaches a term's monthly
price, found by scanning 10–500 with `creditsAmountCents`, rather than a division by one unit
price that no longer exists.

The minimum stays 10: at $0.70 the fixed payment fee is 10% of the smallest purchase, down from
16%.

### Allowance figures are parameters, not copy

The catalog's `includes` and the web's `plan_*_include_*` messages type "150" today. They become
templates filled from `limit`, `source_additions` and `translations`, in the catalog and in both
locales. The existing scenario "the advertised allowance matches the enforced cap" then holds by
construction instead of by a test comparing two typed strings.

### Affiliate terms: rated by purchase, 12 months, 60-day window

`AFFILIATE` in `apps/marketing` becomes a list of rates keyed by what was bought (`monthly`,
`quarterly`/`annual`, `credits`), a `months` cap (12), an attribution `withinDays` (60), and the
payout conditions. The headline still reads the best rate from the list; the worked example
still derives its money from `PLANS`, now naming the term and the 12-month total.

Why not keep 30% for life: at 30% the annual term loses money on any referral using most of the
allowance, and the annual commission is paid up front on a year of service. 20% on the longer
terms and a 12-month cap bound both.

### Repricing the provider

`sync-payment-plans` already compares every provider plan with the catalog and PATCHes a drifted
price. It is run once after the catalog change and before the deploy that serves the new prices,
because checkout refuses a provider price that differs from the catalog: between the two steps,
checkout for the two changed terms is refused rather than charged a price the page does not show.

## Risks

- **The Sonnet 5 price is assumed.** Every margin scales with it. The tasks confirm it against
  the Anthropic console before release; if it is higher, re-run the tables in
  `docs/unit-economics.md` and revisit the allowance before shipping.
- **A band edge surprises a buyer** ("why is 24 the same price as 25?"). The page offers the
  larger quantity in that case, stated in the buyer's terms.
- **Affiliates who read the old terms.** The programme is operated by hand and has no recorded
  referrals; the page states the revised terms and their effective date.
