# referral-program

## Why

`menu-referral` (#159) gave the referral program a menu entry and a page that says "coming soon".
Its "Later" section settled what the program is: a member shares a code, the person who uses it
gets a discount, and the member earns a cash share of what that person pays, tracked as pending and
then confirmed, and paid by hand for now. This change builds it.

Two properties matter more than the features. The first is that **money is never lost or counted
twice**. A commission is owed only because a payment happened, and payments already arrive through
three paths that all run (the buyer's return, the provider's notification and reconciliation). The
second is that it **needs nothing new to stay correct**: no third-party referral service, no new
webhook, no scheduled job that can fail to run.

## What Changes

- **One shared code per member.** It has 8 characters from an unambiguous alphabet, is shown as
  `XXXX-XXXX` and is case-insensitive. Any number of people can use it for **60 days** from when it
  was made. After that it is refused, and the member makes a **new** code. An expired code is never
  extended, so a code posted somewhere cannot come back.
- **The invite link.** A code is shared as `/invite/CODE`, a page of its own (`/r/` is a shared
  resume). It shows, even signed out, **who invited you** (first name and last initial) and the
  discount on the first payment for each plan and for credits. Signed out, it leads to sign-up and
  back, and the new account has the code **applied on arrival** and lands on the **plans with the
  discount already on them**. Signed in, someone who just opens a link presses **Apply code**, which
  leads to the same plans; opening a link alone binds no account to a referrer.
- **Using a code.** It is applied from the invite page or typed on the referral page. A code is
  claimed **once per account and never changes**, and **only by an account with no subscription
  running** (active, past due, or cancelled with paid time left). It is refused when it is the
  person's own, when the account has a running subscription or already used a code, or when the code
  is unknown or expired. **Making** a code is open to every member, free plan included.
- **The discount.** It is bigger on longer terms and halves with time:

  | First payment | Within 30 days of applying | Days 31–60 | After 60 |
  | ------------- | -------------------------- | ---------- | -------- |
  | Monthly plan  | 20%                        | 10%        | none     |
  | Quarterly     | 25%                        | 12.5%      | none     |
  | Annual        | 30%                        | 15%        | none     |
  | Credits       | 15%                        | 7.5%       | none     |

  Only the first payment after applying the code is discounted. The amount is always decided by the
  server, from a tier (`full` or `half`), never a figure:
  - credits: a lower order total;
  - a plan: a separate provider plan per tier whose first cycle is discounted and whose later cycles
    are at the catalog price. The price check refuses a checkout when the provider's two prices
    differ from the catalog.

  The plans page and checkout show the discounted first payment wherever it will be charged, and
  the normal price of every renewal after it. Where no referral plan is configured, they say
  nothing about a discount and charge the normal price, so nothing is promised that cannot be
  honoured.

- **The copy sells the program; it does not explain its mechanics.** People read "up to 30% off
  your first payment" and "you earn up to 30% of what they pay". The discount windows, the half
  tier, the refund hold, the payout threshold and the per-term rates are rules the server applies,
  and appear in no screen's copy; where a figure matters, the screen shows the exact one charged.

- **The commission.** The member earns, on what the person actually paid:
  - **30%** of monthly plan payments;
  - **20%** of quarterly and annual payments;
  - **25%** of credits.

  It counts for **12 months** from the first payment, and only when that first payment came within
  60 days of entering the code. These are the same rates and windows as `/affiliates`, kept in one
  table in `libs/core` (`REFERRAL`).

- **Durable by construction.** The commission is written **in the same transaction** that records
  the purchase (`applyOnce`), and it takes its id from the purchase. Redeliveries, the buyer's
  return and reconciliation therefore produce one commission. A refund or reversal of that payment
  marks it **reversed** in the same transaction as the refund. When the referred person's
  subscription ends, payments stop, so the commissions stop too. There is nothing to cancel.
- **Pending, payable, paid.** A commission is **pending** for 30 days (the refund window), then
  **payable**. That is worked out from its date when it is read, so no job flips it. **Paid** is set
  when a payout is made by hand. A reversal after payout shows as a negative amount against the
  next payout.
- **The referral page**, in the app's style, shows:
  - the code, its invite link, a copy button and how long the code has left;
  - for an account with no running subscription that has not used a code, a field to enter one;
  - **how many people use the code**: paying, free and ended;
  - **estimated earnings**: earned so far plus the expected commission on the renewals still due
    within each person's 12 months, as one figure with what has been earned under it;
  - one row per person: first name and last initial, the date they joined, their status and what
    they have earned.
- **No new webhook.** The events that already arrive (subscription payment, credits captured,
  refunded and reversed, for sales and captures) carry everything needed.

## Non-goals

- **Automatic payouts.** Payouts are made by hand from the payable total; the PayPal Payouts API and
  its webhooks are a later change.
- **Partner affiliates.** `/affiliates` stays an application by email, operated by hand, and is not
  changed here.
- **Dispute webhooks.** A dispute that is lost reaches us as a reversal, which is handled.
- **Fraud scoring beyond the basics.** The checks are your own code, one referrer per account,
  free-plan accounts only, one code per account, and the 60-day code expiry.
- **A discount on every payment.** Only the first paid purchase is discounted.

## Capabilities

### New Capabilities

- `referrals`: codes, claiming one, the first-purchase discount rule, commissions, and the
  referrer's overview with its estimate.

### Modified Capabilities

- `payments`: applying a payment also writes the commission it earns and reverses it on refund;
  checkout starts a discounted purchase for a referred account; provisioning also creates the
  referral plans.
- `data-retention`: three new stores are declared, `referral_codes`, `referrals` and
  `commissions`.

## Impact

- **libs/core**:
  - `referral.ts`: the terms table, the code format, and the pure rules (claim refusal, discount,
    commission, status, estimate);
  - `ReferralStore` port;
  - `PaymentPort.offersReferralDiscount` and `CheckoutRequest.referral_discount`;
  - the inventory entries.
- **apps/api**:
  - Firestore and in-memory `ReferralStore`. This change is the **owner** of the `ReferralStore`
    adapter.
  - `PaymentState` reads the referral and writes the commission.
  - `apply.ts` writes and reverses commissions.
  - The billing service asks for the discount.
  - The PayPal adapter adds referral plans, a discounted credits total and the two-cycle price
    check.
  - `sync-payment-plans` also provisions the referral plans.
  - Routes `GET /referral`, `POST /referral/code`, `POST /referral/claim` (rate limited per
    account) and the public `GET /public/referral/:code` (rate limited per address; the masked name,
    expiry and offers, never a uid or email).
  - Account deletion erases codes and referrals and puts commissions on hold.
- **apps/web**:
  - the Referral page;
  - the `/invite/:code` page, signed out (before sign-in, in `AppRoot`) and signed in (in the shell),
    applying the code on arrival for an account that continued from it;
  - the plans page priced at the discount (`referralPrice` in `libs/core`);
  - the discount line in the order summary;
  - `ReferralClient`;
  - English and Spanish copy.
- **Config**: `PAYPAL_PLAN_ID_PRO_{MONTHLY,QUARTERLY,ANNUAL}_REFERRAL` (full) and `..._REFERRAL_HALF`.
  These are optional; when one is absent, that term is sold without a discount at that tier.
- **Cost**: zero LLM spend. Two to three small Firestore reads are added to the payment transaction.
- **PII, retention and deletion.**
  - `referrals/{uid}` links two account ids, the claim date and the date of the first payment. It is
    erased when the referred account is deleted.
  - `referral_codes` holds the code, its owner and a use count. It is erased with its owner.
  - `commissions` holds amounts, rates, dates and two account ids, and no name or content. It is a
    financial record, held 10 years after the referrer's account is deleted, like `purchases`.
  - The referred person's first name and last initial are **read from their profile when the
    referrer opens the page** and never copied. The referrer's own first name and initial are shown
    on their public invite page, which they chose to share. A deleted account shows as "A former member". No
    email is ever shown.
