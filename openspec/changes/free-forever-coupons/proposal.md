# free-forever-coupons

## Why

The owner wants to give some people Pro for free, for good: a friend, a tester, a partner. Today that
means writing a `subscriptions` document by hand. There is no way to hand someone a code they can
use themselves at checkout.

## What Changes

- **Coupon codes made only from the terminal.** `pnpm nx run api:create-coupons [-- --count N]`
  prints N new codes. No route creates a coupon, and Firestore's default deny keeps the collection
  out of every client, so making one requires the project's admin credentials.
- **One use each.** A coupon is redeemed by exactly one account and is then spent. Ten runs (or
  `--count 10`) make ten codes for ten people.
- **What it gives: Pro, free, forever.** Redeeming writes a complimentary Pro subscription
  (`provider: manual`, no period end), the kind of plan that is already granted by hand. Nothing new
  enforces it. The meter, the billing screen ("Complimentary. No charge.") and the provider sweeps
  already treat that record as Pro with nothing to bill, renew or cancel.
- **One field for both codes.** The checkout's referral code field becomes **Referral or coupon
  code**. A coupon is 12 symbols (`XXXX-XXXX-XXXX`) and a referral code is 8, so the field can tell
  them apart. Either one is accepted there, and a coupon is accepted even after a referral code
  was used.
- **Checkout at zero.** Once a coupon is redeemed, the order summary shows the coupon taking the
  whole price off and **$0.00 due today**. The PayPal and card controls give way to **Start using
  Pro**. The plan is already active, so the button only leaves the page. No card is asked for.
- **Refusals.** Redemption is refused for a code that is unknown or already spent, and for an
  account that already has a running plan (paid or complimentary). Someone with a running paid plan
  would otherwise keep being billed by PayPal. Attempts are rate limited per account.

## Non-goals

- Percentage or time-limited coupons. A coupon gives one thing, Pro forever.
- Revoking a redeemed coupon from the terminal. Editing `subscriptions/{uid}` by hand still works.
- Showing coupons anywhere in the app outside checkout.

## Capabilities

### New Capabilities

- `coupons`: making codes from the terminal, redeeming one, the complimentary plan it grants, the
  checkout at zero, and the store's retention.

## Impact

- **libs/core**:
  - `codes.ts`: the code alphabet, generation and normalisation, now shared with referral codes;
  - `coupon.ts`: `COUPON`, the code format, `redeemCoupon` (the pure rule) and `parseCheckoutCode`;
  - `CouponStore` port;
  - the `coupons` entry in `DATA_INVENTORY`.
- **apps/api**:
  - Firestore and in-memory `CouponStore`. This change is the **owner** of the `CouponStore`
    adapter. Redemption is one transaction over `coupons/{hash}` and `subscriptions/{uid}`.
  - `POST /coupons/redeem`, rate limited per account (`coupon_redeem`);
  - the `create-coupons` command;
  - an account-deletion eraser.
- **apps/web**:
  - `CouponClient`;
  - the field accepts either code;
  - `OrderSummary` gains a free state;
  - checkout swaps the payment controls for **Start using Pro**;
  - English and Spanish copy.
- **Cost**: zero LLM spend.
- **PII, retention and deletion.** A coupon document holds a SHA-256 hash of the code (never the
  code itself), when it was made, and when and by which account it was redeemed. That is one uid
  and no content. It is erased when the redeeming account is deleted, which leaves the code
  unknown and so still spent. The complimentary subscription is a `subscriptions` record and is
  held like any other.
