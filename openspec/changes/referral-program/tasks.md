# referral-program — Tasks

## 1. Domain (libs/core)

- [x] 1.1 `referral.ts`: `REFERRAL` terms, the code alphabet, `generateReferralCode`,
      `normalizeReferralCode`, `formatReferralCode`, schemas (`ReferralCode`, `Referral`,
      `Commission`, the overview, invite and preview views), and the pure rules `claimRefusal`,
      `referralDiscount` (tiers), `discountPercent`, `discountedCents`, `commissionFor`, `commissionStatus`, `summarizeReferrals`, `maskedName`.
- [x] 1.2 `ports/referral-store.ts`: `ReferralStore` (live code, get code, create code, claim, get,
      list by referrer, list commissions).
- [x] 1.3 `PaymentPort.offersReferralDiscount(item, tier)` and `CheckoutRequest.referral_discount`
      (a tier).
- [x] 1.4 `DATA_INVENTORY`: `referral_codes` (erase), `referrals` (erase), `commissions` (legal hold,
      `expires_ttl`).

## 2. API (apps/api)

- [x] 2.1 `PaymentState`: the snapshot reads `referrals/{uid}` and, for a loaded purchase,
      `commissions/{purchase.id}`; the change writes `referral` and `commission`. Firestore and
      in-memory.
- [x] 2.2 `apply.ts`: a recorded purchase writes its commission and sets `first_paid_at`; a refund
      reverses the commission.
- [x] 2.3 Firestore and in-memory `ReferralStore` (code `create()`, transactional claim).
- [x] 2.4 Billing service: a checkout by a referred account within its window passes
      the tier as `referral_discount` when the port
      offers it.
- [x] 2.5 PayPal adapter: referral plan ids per tier (`plan:term:referral`,
      `plan:term:referral:half`), a discounted credits total, and the two-cycle price check.
      `readPlanIdMap` reads the `_REFERRAL` and `_REFERRAL_HALF` vars.
- [x] 2.6 `sync-payment-plans`: provision a full and a half referral plan per term (TRIAL cycle
      discounted, REGULAR at catalog).
- [x] 2.7 Routes: `GET /referral`, `POST /referral/code`, `POST /referral/claim` (rate limited as
      `referral_claim`; only with no running subscription), and the public `GET /public/referral/:code` (`public_read`).
- [x] 2.8 Account deletion: erasers for codes and referrals; the financial hold stamps commissions.
      TTL override for `commissions.expires_ttl`.
- [x] 2.9 End-to-end route test: make a code, claim it, buy at a discount, earn, refund, overview;
      the public preview; the half tier after 30 days and none after 60;
      refusals (expired, own code, already referred, running subscription). Adapter test: discounted credits total and plan per tier, and a
      mispriced referral plan refused.

## 3. Web (apps/web)

- [x] 3.1 `api/referral.ts`: `ReferralClient`.
- [x] 3.2 `routes/Referral.tsx`: the code card, the people and estimated-earnings cards, the list,
      entering a code, and how it works.
- [x] 3.3 `/invite/:code`: `features/referral/PublicInvite.tsx` signed out (shown by `AppRoot`
      before sign-in) and `routes/ReferralInvite.tsx` in the shell, sharing `InviteCard` (referrer,
      discount per item and tier); "Apply code" claims.
- [x] 3.4 Checkout: the referral discount row in `OrderSummary`, at the invite's tier.
- [x] 3.5 Copy in `messages/en.json` and `messages/es.json`.
- [x] 3.6 Behaviour tests of the referral page, the invite page (signed in and out) and checkout.
- [x] 3.7 Arriving from the signed-out invite applies the code and opens `/upgrade`
      (`rememberInvite` / `rememberedInvite` / `forgetInvite`); "Apply code" opens `/upgrade` too.
- [x] 3.8 `/upgrade` prices every covered first payment at the discount (`referralPrice` in
      `libs/core`): `PlanCard` / `TermPrice` and `CreditsCard` / `OnDemand`, plus a banner.
- [x] 3.9 Copy that sells, not explains: no discount windows, half tier, hold, payout threshold or
      per-term rates on any screen; the invite card lists the discount per item, no table of tiers.
- [x] 3.11 Checkout's referral code field (`ReferralCodeField`): the applied code, or a field filled
      from the last invite opened (`rememberSeenCode`); the summary row names the period it covers.
- [x] 3.12 The invite card shows the code; the plans banner names it; the card chip says "first
      month / 3 months / year". CI passes the six referral plan ids to the API.
- [x] 3.10 Behaviour tests: the auto-apply on arrival, and the discounted first payment on plans.

## 4. Checks

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm nx format:check`,
      `pnpm exec tsc -b apps/web/tsconfig.spec.json`.
- [ ] 4.2 `openspec validate referral-program --strict`.
