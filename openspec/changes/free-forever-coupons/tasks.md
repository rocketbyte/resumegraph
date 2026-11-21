# free-forever-coupons — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `codes.ts`: the alphabet, `generateCode`, `normalizeCode`, `formatCode`; referral codes
      use them.
- [x] 1.2 `coupon.ts`: `COUPON`, `CouponSchema`, `generateCouponCode`, `normalizeCouponCode`,
      `redeemCoupon`, `parseCheckoutCode`, `CouponRedeemRequestSchema`.
- [x] 1.3 `ports/coupon-store.ts`: `CouponStore` (create, redeem, removeRedeemedBy).
- [x] 1.4 `DATA_INVENTORY`: `coupons` (erase).

## 2. API (apps/api)

- [x] 2.1 Firestore `CouponStore`: hashed ids, `create()`, a transaction over the coupon and
      `subscriptions/{uid}`.
- [x] 2.2 In-memory `CouponStore` over the in-memory subscription store.
- [x] 2.3 `POST /coupons/redeem` (rate limited as `coupon_redeem`), wired in composition, plus the
      eraser.
- [x] 2.4 `create-coupons` command and nx target.
- [x] 2.5 Route test: redeem → complimentary Pro; spent, unknown, subscribed refusals; re-submit.

## 3. Web (apps/web)

- [x] 3.1 `CouponClient` and `CouponRedeemError`.
- [x] 3.2 The field accepts either code, labelled "Referral or coupon code".
- [x] 3.3 `OrderSummary` free state; checkout shows "Start using Pro" instead of payment.
- [x] 3.4 English and Spanish copy.
- [x] 3.5 Checkout behaviour test: a coupon brings the total to $0.00 and removes payment.

## 4. Checks

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm nx format:check`,
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`.
- [x] 4.2 `openspec validate free-forever-coupons --strict`.
- [ ] 4.3 Run `create-coupons` and a redemption against the Firestore emulator (needs Java 21+).
