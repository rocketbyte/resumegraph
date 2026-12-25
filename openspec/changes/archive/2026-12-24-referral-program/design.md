# referral-program — Design

## Context

Everything a commission depends on already passes through one function. `applyPaymentEvent`
(`apps/api/src/payments/apply.ts`) is reached from the buyer's return, the provider notification
and reconciliation. Through `PaymentState.applyOnce` it pairs the idempotency guard
(`payment_events/{event_id}`) with its effect in **one Firestore transaction**. A purchase is
recorded there exactly once per provider payment, and a refund resolves to that purchase there.

PayPal has no coupons. A subscription is created against a provider **plan**, and plan billing
cycles can be a `TRIAL` cycle (paid or free, a fixed number of times) followed by a `REGULAR` cycle.
An order (credits) carries its amount inline.

## Decisions

### 1. The commission is written inside the payment transaction

`PaymentStateSnapshot` gains `referral` (`referrals/{owner}`) and `commission`
(`commissions/{purchase.id}`, read only when a purchase was loaded by reference). Both are read
before any write, as Firestore requires. `PaymentStateChange` gains `referral` and `commission`.

- **A new purchase** (subscription payment or credits) on an account with a referral:
  `commissionFor(referral, purchase)` decides the commission, which is written with the purchase.
  The referral's `first_paid_at` is set if it was absent.
- **A refund** of a purchase that earned a commission sets `status: 'reversed'` and `reversed_at`,
  in the same transaction as marking the purchase refunded.

Why not a separate consumer, outbox or trigger? Each of those is a second write that can fail on its
own. With one transaction, a commission exists **iff** the purchase exists. The commission id is the
purchase id, so even a hand-run rebuild is idempotent.

Alternative rejected: a Firestore `onCreate` trigger on `purchases`. It runs at least once, so it
needs its own idempotency, and it can lag or fail independently of the purchase.

### 2. Rules are pure functions in `libs/core`

`libs/core/src/lib/referral.ts` holds `REFERRAL` (every number, in one place) and:

| Function                                                             | Decides                                                                                                                                                                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `generateReferralCode(random)`                                       | 8 Crockford base32 symbols from injected randomness.                                                                                                                                                   |
| `normalizeReferralCode(input)`                                       | Upper-cases, drops spaces and dashes, maps `I/L → 1` and `O → 0`. Returns null unless it has 8 valid symbols.                                                                                          |
| `claimRefusal({ code, referredId, existing, hasSubscription, now })` | `unknown_code`, `code_expired`, `own_code`, `already_referred` or `has_subscription`, or null when the claim is allowed.                                                                               |
| `referralDiscount(referral, now)`                                    | `{ tier, until, ends }` before the first payment after the claim: `full` within 30 days, `half` until day 60, else null.                                                                               |
| `discountPercent(item, tier)`                                        | `REFERRAL.discounts[item]` (monthly 20, quarterly 25, annual 30, credits 15), halved for `half`.                                                                                                       |
| `discountedCents(cents, percent)`                                    | `cents − round(cents × percent / 100)`.                                                                                                                                                                |
| `commissionFor(referral, purchase)`                                  | null unless amount > 0 and the first payment (this one, or `first_paid_at`) is within 60 days of the claim and the purchase is within 12 months of the first payment. Then the rate × amount, rounded. |
| `commissionStatus(commission, now)`                                  | `reversed`, `paid`, `payable` (earned at least 30 days ago) or `pending`.                                                                                                                              |
| `summarizeReferrals(input, now)`                                     | The overview: people (total, paying, free, ended), earnings (pending, payable, paid, expected, estimated total) and one row per person.                                                                |

The **rate** depends on what was paid for: credits 25%, a monthly subscription payment 30%, any
other term 20%. The term comes from the purchase record, which already resolves it from the amount
or the provider plan. A discounted first cycle has no catalog amount, so it falls back to the plan
id's term. That is correct.

The **expected** part of the estimate covers each paying person (subscription `active` or
`past_due`, and not set to cancel): the renewals still due, stepping from `current_period_end` by
the term's months while before `first_paid_at + 12 months`, each worth rate × the term's billed
amount. The number is honest by construction: it is labelled an estimate, it drops to zero when
someone cancels, and only earned commission is ever paid.

### 3. The code: shared, expiring, never reused

- `referral_codes/{CODE}` holds `{ code, owner_id, created_at, expires_at, uses }`. Creation uses
  Firestore `create()`, which fails if the document exists. A collision (one in 10¹² per attempt)
  is retried with a new code, up to 5 times.
- `POST /referral/code` returns the member's unexpired code if they have one; otherwise it makes a
  new one. So there is at most one live code per member and nothing to spam.
- `POST /referral/claim` runs one transaction. It reads the code and `referrals/{uid}`, applies
  `claimRefusal`, creates the referral and increments `uses`. Two people claiming at once both
  count. The same person claiming twice is refused by the existing referral.
- `hasSubscription` is `holdsLiveSubscription(subscription, now)` (`libs/core`): active, past due,
  or cancelled with paid time left, a plan granted by hand included. Read before the transaction.
  A code is for an account with no subscription running: the discount is on a first payment, and
  someone already subscribed has made it. An account whose subscription ended, or that only bought
  credits, may claim; its discount and
  commissions start with its first payment **after** the claim. The race is a subscription landing
  in the same instant as the claim; its only effect is that the payment does not earn (the referral
  did not yet exist in that payment's transaction), which errs on the side of not paying.
- Claims are **rate limited** per account (`referral_claim`, 20 an hour), so codes cannot be
  enumerated. With 32⁸ codes, 20 guesses an hour is noise.

### 4. The discount

`PaymentPort` gains `offersReferralDiscount(item, tier): boolean` and `CheckoutRequest` gains
`referral_discount?: 'full' | 'half'`. The billing service sets the tier only when
`referralDiscount(referral, now)` gives one **and** the port offers it for the item at that tier. No
percentage travels: the adapter computes it with `discountPercent(item, tier)` from `REFERRAL`, so
there is no number for a caller to choose.

The tier is decided when the checkout starts. A checkout opened on day 30 and paid on day 31 is
charged the full discount, because that is the price the buyer approved; the window closes on new
checkouts, not on approvals in flight.

The PayPal adapter:

- **Credits**: the order total is `discountedCents(creditsAmountCents(q), discountPercent('credits', tier))`, and `custom_id` stays
  `uid:quantity`. The capture's amount is what was paid, so the purchase and the commission record
  the discounted figure.
- **Subscriptions**: it uses the plan id configured at `plan:term:referral` (full) or
  `plan:term:referral:half`. `assertPriceMatches` checks the plan's `TRIAL` cycle against
  `discountedCents(billed, discountPercent(term, tier))` and its `REGULAR` cycle against
  `billed`, and refuses on any difference (`price_mismatch`, 503, reported). `catalogPlan` already
  reads `plan:term` from the key and ignores the suffix, so notifications resolve exactly as today.
  Renewals at the `REGULAR` price match `termForAmount`.
- **Not configured**: `offersReferralDiscount` is false for that term and tier. Checkout then charges the
  normal price, and the overview tells the web app which items are discounted, so checkout never
  displays a discount it will not charge.

Two discounted checkouts opened before the first payment would both be discounted. The window is
the time between opening a checkout and paying; that is accepted, and stated here rather than
guarded with a reservation that would itself need expiring.

### 5. What the web app shows

- `GET /referral` returns the overview in one request: the code (or null), the summary, the rows,
  `invited` (the caller's discount, if any: its tier, until when, and `offers` naming each item and
  its percentage at that tier) and `can_claim` (no code claimed yet and no running subscription).
  Making a code (`POST /referral/code`) has no plan check: any member can share one.
- `GET /public/referral/:code` is the invite's preview, readable signed out: the referrer's masked
  name (or null), the expiry, whether it is live, and the full-tier `offers` (the half tier is each
  halved). It is limited per address (`public_read`), like a shared resume, carries
  `X-Robots-Tag: noindex`, and answers an unknown code with 404. It never returns a uid or email.
- `/referral`:
  - with no code, a card to make one;
  - otherwise the code card (code, copy link, days left, uses), two stat cards (people using the
    code; estimated earnings broken down as earned so far plus expected) and the list of people;
  - for an account with no running subscription that has not used a code, a field to enter one;
  - a short "how it works" block: what a friend gets and what the member earns, as "up to".
- **The copy sells; it does not explain the mechanics.** What a person reads is the benefit: up to
  30% off the first payment, up to 30% of what the people they invite pay. The discount windows, the
  half tier, the refund hold, the payout threshold and the rate per term are the program's rules,
  applied by the server (`REFERRAL`), and appear in no screen's copy. A screen that has to show a
  figure shows the exact one the account will be charged (the plans page, checkout), so nothing
  is hidden by leaving the rules out. The estimate is "earned so far" plus the expected renewals,
  shown as one figure with what has been earned under it; pending, payable and paid stay in the
  overview's data for the payout operator.
- `/invite/:code` is its own page, not `/r/` (which `firebase.json` and the dev server send to the
  shared-resume entry). Signed out, `AppRoot` shows it before the sign-in page: a card naming the
  referrer with the discount per item, and "Create a free account" / "I already have an account",
  which open sign-in. Continuing from a live invite remembers its code for the tab
  (`rememberInvite`, `sessionStorage`), and the requested address is kept, so the account lands
  back on the invite inside the shell (`initialDestination`). There, an account that can claim and
  continued from that invite has the code **applied on arrival** and is taken to `/upgrade` — the
  new member sees the plans with the discount on them, not a second button. The remembered code is
  forgotten once tried, whatever the outcome; a refusal shows on the invite card. Without storage
  (a private window that refuses it) the card offers **Apply code** instead. A signed-in account
  that merely opens a link applies it with **Apply code**, which also leads to `/upgrade`: opening
  a link alone never binds an account to a referrer. An account that already has a discount is
  told so, with "See plans"; one that cannot claim is told why.
- `/upgrade` reads `invited` too (the shell reads it on `/upgrade` and `/checkout`). Each card the
  invite covers (`referralPrice(invite, item, cents)` in `libs/core`, the same rule checkout and
  the server use) shows its first payment discounted: the per-month rate beside the catalog rate
  struck through, a "25% off" chip in the saving's slot, and "$53.89 for your first 3 months, then
  $71.85 every 3 months". Credits show the discounted total beside the catalog total. A term the
  invite does not cover (no referral plan configured) shows its normal price, so the page never
  shows a price checkout will not charge. A short banner under the title says the invite is
  applied, up to the top percentage on offer.
- `/checkout` reads `invited` and passes the tier (`inviteTier(invite, item)`) to `OrderSummary`,
  which adds a "Referral discount (20%)" row and states the discounted "Charged today". The renewal
  line keeps the full price. The component takes the tier, not a number; it derives the figure from
  `REFERRAL`.

### 6. Names on the page

The referrer sees "Maria G." The name is built from the referred profile's `first_name` and the
first letter of `last_name` when the page is read. With no first name, or a deleted profile, the
API sends `null` and the page says "A member". Nothing is copied into referral records, so
deleting a profile removes the name everywhere at once.

### 7. Deletion and retention

| Store            | Holds                                          | On account deletion                               |
| ---------------- | ---------------------------------------------- | ------------------------------------------------- |
| `referral_codes` | code, owner, dates, use count                  | erased (owner)                                    |
| `referrals`      | two uids, claim date, first payment date, code | erased (the referred account's own doc)           |
| `commissions`    | uids, amounts, rate, dates, status             | legal hold 10 years (referrer), TTL `expires_ttl` |

A deleted referred person's commissions stay with the referrer as financial records keyed by an
opaque id. Their row shows "A former member". A deleted referrer's commissions are held like their
purchases.

## Risks

- **Referral plans not provisioned.** Subscriptions are sold without a discount and nothing is
  promised; credits are discounted regardless. `sync-payment-plans` prints the env vars to set.
- **A provider trial-cycle price drifts from the catalog.** Checkout is refused and reported, the
  same as today's guard.
- **The estimate is not money.** It is labelled an estimate everywhere, and only commissions
  are paid.
