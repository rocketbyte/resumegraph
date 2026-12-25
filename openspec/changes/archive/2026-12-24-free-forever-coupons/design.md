# free-forever-coupons — Design

## Context

`MANUAL_PROVIDER` already marks a plan granted by hand. The meter enforces it like any plan.
`lifecycle` exempts it from staleness. Reconciliation, refunds and account deletion skip it. The
billing view sends `complimentary: true`, and the web shows "Complimentary. No charge." A checkout
for the plan an account already holds is refused (`already_subscribed`). A coupon therefore needs
only a way to **write that record safely, once per code**.

## Decisions

### 1. A coupon is a hashed, one-use document

`coupons/{sha256(code)}` holds `{ created_at, redeemed_by?, redeemed_at? }`. The code itself is
never stored. It is printed once by the command, so reading the collection does not reveal a
usable code. `create()` fails on an existing document, and a collision is retried.

Codes are 12 Crockford base32 symbols (32¹² ≈ 10¹⁸), shown as `XXXX-XXXX-XXXX`. The alphabet and
normalisation are those of referral codes, moved to `codes.ts` so both formats share them. The
length is what tells the two apart (`parseCheckoutCode`).

### 2. Redemption is one transaction

`CouponStore.redeem({ code, uid, now })` reads the coupon and `subscriptions/{uid}`, applies
`redeemCoupon`, then writes both or neither. `redeemCoupon` is pure (in `libs/core`):

| Coupon / account                                 | Result                            |
| ------------------------------------------------ | --------------------------------- |
| no such coupon                                   | `unknown_coupon`                  |
| redeemed by this account                         | ok, nothing written (a re-submit) |
| redeemed by another account                      | `coupon_used`                     |
| account holds a live subscription (any provider) | `has_subscription`                |
| otherwise                                        | ok: coupon spent, Pro granted     |

The grant is `{ plan: 'pro', provider: 'manual', provider_subscription_id: 'coupon', status:
'active', cancel_at_period_end: false }`, with no period end and with `revision` bumped. It
replaces any ended record.

**Why refuse a live paid plan.** Switching it would leave PayPal billing a subscription the
account no longer uses. The buyer cancels first, and redeems once the paid time has run out.
Coupons are rare and hand-delivered, so that is acceptable.

### 3. Admin-only by construction

No HTTP route creates a coupon. The command uses the Admin SDK, so it needs the project's
credentials, and the Firestore rules' default deny keeps clients out. The command prints the
target (the emulator or the project id) before it writes, so codes do not end up in the wrong
place by accident.

### 4. The checkout field

`ReferralCodeField` is labelled **Referral or coupon code**. It is shown when the account can
claim a referral code **or** holds no live subscription, which is the coupon's own condition. The
shell sends a 12-symbol code to `POST /coupons/redeem` and refreshes billing; anything else goes
to the referral claim as before. Coupon refusals have their own messages.

Once billing reports a complimentary plan with no end, checkout for a subscription item:

- shows the plan, a **Coupon, free forever** row taking the whole first payment off, and
  **Charged today $0.00**;
- says "No card needed. Pro stays free for as long as you keep your account.";
- replaces the payment controls with **Start using Pro**, which goes to the workspace.

The wording is **Start using Pro**, not "Subscribe for $0". The plan is already active when the
code is applied, so a button promising to subscribe would suggest a step that does not exist.

A credits checkout is unchanged. Credits are a separate product.

### 5. Deletion

The `coupons` store is in `DATA_INVENTORY`, erased on account deletion (`redeemed_by == uid`).
With the document gone the code is unknown, so it stays spent.

## Risks

- **Codes leak.** Each one can be used only once. A leaked unused code is a lost seat, not an
  open door.
- **A late provider activation for an old subscription** overwrites any record whose provider id
  differs, a hand grant included. This already holds for manual grants and is not new here.
