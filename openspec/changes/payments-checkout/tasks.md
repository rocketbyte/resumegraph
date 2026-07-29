## 1. The catalog (`libs/core`)

- [x] 1.1 Restructure `PLANS` to three subscription tiers: `free` ($0, limit 3), `starter` ($20,
      limit 30), `pro` ($50, limit 150). Update `PlanIdSchema` and `PLAN_LIMITS` from the same
      source. Write each tier's `includes` from capabilities that ship today.
- [x] 1.2 Add `PACKS` — one-time products keyed by id, each with `name`, `price_cents`, `currency`,
      `credits`. Seed `single` ($2, 1 credit). Infer `PackId`; add `PackIdSchema`.
- [x] 1.3 Add `grants: readonly Entitlement[]` to each plan, with `Entitlement` a string-literal
      union. Grant `template_export` to `starter` and `pro`. Add `planGrants(plan)` and
      `planHasGrant(plan, entitlement)`.
- [x] 1.4 Test: the allowance stated in every plan's `includes` equals its enforced `limit`; no
      plan's `includes` mentions an entitlement no shipped feature reads (assert `template_export`
      is granted and unadvertised); no catalog value is a provider identifier.
- [x] 1.5 Extend `UsageViewSchema` with `credits: z.int().min(0)` and an optional `subscription`
      block (`status`, `current_period_end`, `cancel_at_period_end`).

## 2. The ports (`libs/core`)

- [x] 2.1 Add `ports/payments.ts`: `Entitlement` consumers aside, define `CheckoutItem`
      (`{kind:'subscription', plan}` | `{kind:'one_time', pack}`), `CheckoutRequest`, `Checkout`,
      the `PaymentEvent` union from the design, and `PaymentPort`. Framework-free; no provider name
      anywhere in the file.
- [x] 2.2 Add `ports/subscription-store.ts`: `Subscription` type + `SubscriptionStore`
      (`get(uid)`, `upsert(subscription)`).
- [x] 2.3 Add `ports/purchase-store.ts`: `Purchase` type + `PurchaseStore` (`record(purchase)`,
      `listByOwner(uid)`), and the applied-event guard used for idempotency.
- [x] 2.4 Export all three from the ports barrel; extend the barrel's "no SDK dragged in" test to
      cover them.
- [x] 2.5 Delete `ports/billing.ts` and its export. Remove `commit` from `UsageMeter`; add
      `source: 'allowance' | 'credit'` to `Reservation`.

## 3. Metering (`apps/api`)

- [x] 3.1 Add `credit_balance` to the `Usage` schema (default 0) and carry it across the period roll
      in `normalize()` — the line that implements "credits never expire". Test the roll explicitly.
- [x] 3.2 Rewrite `createMeter.reserve`: allowance first, credit fallback, both inside the existing
      `withUsage` transaction. Return the drawing `source`.
- [x] 3.3 Rewrite `release` to refund by `source`, clamped at zero for both buckets.
- [x] 3.4 Delete `commit` from the meter and from its call sites in `routes/runs.ts` and
      `routes/cover-letters.ts`.
- [x] 3.5 Resolve the enforced plan from `SubscriptionStore` inside `withUsage`, stamping it onto
      the usage document; no active subscription ⇒ `free`.
- [x] 3.6 Extend `makeUsageView` with the credit balance and subscription block; re-read the
      subscription from the provider when the stored `current_period_end` has passed.
- [x] 3.7 Tests: allowance-before-credit ordering, credit fallback at the cap, concurrent reserve
      with exactly one credit yielding one success, release-by-source, period roll preserving both
      credits and plan.

## 4. Stores (`apps/api`)

- [x] 4.1 `firestore-subscription-store.ts` over `subscriptions/{uid}`.
- [x] 4.2 `firestore-purchase-store.ts` over `purchases/{id}`, owner-scoped `listByOwner`.
- [x] 4.3 `payment_events/{event_id}` guard: create-if-absent inside the same transaction that
      applies the event's effect. Landed as `payments/state.ts` (`PaymentState.applyOnce`), shaped
      like `UsageCounters` — the guard and the effect cannot be separate calls without either losing
      a payment or double-applying one.
- [x] 4.4 Firestore security rules — **no rule added**: the file's default-deny is already exactly
      right for all three collections. Entitlement is decided by a signature-verified provider event
      applied server-side, and the client reads its plan through `GET /usage` / `GET
/billing/purchases`, never from Firestore. An owner-read rule would widen access for no caller.
      Documented in `firestore.rules` so the absence reads as a decision.
- [x] 4.5 Wire all three through `traceStore()` in `composition.ts` so they appear as `db.query`
      spans like every other store (#24's decorator, not an edit to the adapter).

## 5. The PayPal adapter (`apps/api`)

- [x] 5.1 `adapters/paypal/client.ts` — OAuth2 client-credentials token with in-process expiry
      caching, base URL from the configured environment (default sandbox), credentials read at call
      time (#12's rule). No SDK; `fetch` only.
- [x] 5.2 `adapters/paypal/payments.ts` — `createCheckout` for a **subscription**: `POST
/v1/billing/subscriptions` with `custom_id = uid`, `application_context.return_url` /
      `cancel_url`, and `PayPal-Request-Id` for idempotency; return the `approve` link.
- [x] 5.2b `createCheckout` for a **one-time** pack: `POST /v2/checkout/orders` (intent `CAPTURE`)
      with `custom_id = uid` on the purchase unit; return the `approve` link.
- [x] 5.3 `createCheckout` price guard: `GET /v1/billing/plans/{id}`, compare amount + currency to
      the catalog, refuse with a `DomainError` naming both figures when they differ.
- [x] 5.4 `confirm(reference)`: `GET` the subscription, or capture the order when approved-and-
      uncaptured, and map the result to a `PaymentEvent` with the derived deterministic `event_id`.
- [x] 5.5 `cancelSubscription`: `POST /v1/billing/subscriptions/{id}/cancel`.
- [x] 5.6 `readWebhook`: verify via `POST /v1/notifications/verify-webhook-signature` with
      `PAYPAL_WEBHOOK_ID` and the **raw** body; map `BILLING.SUBSCRIPTION.ACTIVATED` /
      `.CANCELLED` / `.EXPIRED` / `.SUSPENDED` and `PAYMENT.CAPTURE.COMPLETED` / `.REFUNDED` to
      domain events; return `null` for every other verified type.
- [x] 5.7 Plan-id mapping (`PAYPAL_PLAN_ID_STARTER`, `PAYPAL_PLAN_ID_PRO`) resolved in the adapter,
      never in `libs/core`.
- [x] 5.8 Tests against a stubbed **client** rather than `fetch` — the client is already an injected
      interface, and what these tests are about is the translation between PayPal's vocabulary and
      the domain's, not HTTP. Covers event mapping per handled type, `null` for an unhandled one and
      for an unmapped plan id, the price and currency mismatch refusals, and the raw-body splice.

## 6. Applying events (`apps/api`)

- [x] 6.1 `payments/apply.ts` (`makeApplyPaymentEvent`) — the single place entitlement state
      changes. Switches on `kind` and writes subscription / credit balance / purchase inside one
      `PaymentState.applyOnce` transaction with the `payment_events` guard.
- [x] 6.2 `subscription_cancelled` sets `cancel_at_period_end` and leaves the plan in force;
      `subscription_ended` drops the account to `free`.
- [x] 6.3 `credits_purchased` increments `credit_balance` and records the purchase.
- [x] 6.4 `payment_refunded` reverses the credit grant, clamped at zero.
- [x] 6.5 Tests: each event kind applied twice changes state once; the return-path and webhook-path
      event ids for one activation collide.

## 7. Routes (`apps/api`)

- [x] 7.1 `POST /billing/checkout` (authed) — body `{ item }`, returns `{ approval_url }`. Refuses
      the free plan and the caller's current plan.
- [x] 7.2 `POST /billing/confirm` (authed) — body `{ reference }`, calls `confirm()` then
      `applyPaymentEvent`, returns the fresh usage view.
- [x] 7.3 `POST /billing/cancel` (authed) — cancels at the provider, marks pending cancellation,
      returns the fresh usage view.
- [x] 7.4 `GET /billing/purchases` (authed) — owner-scoped purchase list.
- [x] 7.5 `POST /payments/webhook` — registered **outside** the auth middleware, explicitly. Reads
      `c.req.text()` and verifies before parsing. Invalid signature ⇒ 401, empty body, **no**
      `captureException`. Always 2xx on a verified event, including an already-applied one.
      **A probe of the packaged artifact caught this returning 500, not 401**: a request with no
      signature headers made PayPal reject the _verification request_ with a 400, which surfaced as
      an infrastructure fault — reported to Sentry and redelivered 25 times, the exact quota drain
      the bare-401 rule exists to prevent. Now: missing headers short-circuit with no provider call
      at all; a 4xx from the verifier is a failed verification; only a 5xx or network error stays a
      fault, so a genuinely unverifiable notification is still retried.
- [x] 7.6 Confirm the webhook route is excluded from Sentry error reporting for signature failures
      and that no provider reference reaches a span attribute (#24's PII rule).
- [x] 7.7 Route tests: unauthenticated webhook accepted with a valid signature and refused without;
      raw body used for verification; checkout refused for the free plan.

## 8. Plan provisioning

- [x] 8.1 `apps/api/src/dev/sync-payment-plans.ts` — create-or-update the PayPal product and one
      billing plan per paid catalog tier, reprice when it drifted, print the resulting ids.
      Idempotent, and it never runs at startup. **Verified twice against the real sandbox**, which
      caught a bug the unit tests could not: `GET /v1/billing/plans` omits `billing_cycles`
      entirely, so reading the price from the list yielded null for every plan, the sync concluded
      every price had drifted, and the reprint-to-an-unchanged-value call 422'd
      (`PRICING_SCHEME_INVALID_AMOUNT`). Now reads each plan's price from its detail endpoint, and
      leaves a plan alone when its price cannot be read rather than repricing blind.
- [x] 8.2 Register it as an Nx target (`nx run api:sync-payment-plans`).
- [x] 8.3 Document the two-step setup in the change README: run the command, paste the ids into
      config.

## 9. Web (`apps/web`)

- [x] 9.1 API client methods for checkout, confirm, cancel, and purchase list.
- [x] 9.2 Account Settings plan card: current plan, price, inclusions, quota, credit balance with
      the "after allowance, never expires" note, renewal date, and end date when cancelling.
- [x] 9.3 Plan options: every purchasable tier other than the current one, plus the one-time pack.
      Selecting one redirects to the approval URL.
- [x] 9.4 `/billing/return` route: posts the reference to `POST /billing/confirm`, shows the
      outcome, refreshes the usage view without a reload. A provider-side cancel returns here and
      changes nothing, presented as neutral rather than as a failure.
- [x] 9.5 Cancel flow with a confirmation dialog stating the end date.
- [x] 9.6 Purchase history list, with an explicit empty state.
- [x] 9.7 Remove the "billing isn't connected" copy and its disabled controls.
- [x] 9.8 Tests: upgrade redirects, return applies and refreshes, abandoned return is neutral,
      cancel requires confirmation, current plan is not purchasable.

## 10. Marketing (`apps/marketing`)

- [x] 10.1 Render three subscription tiers from the catalog.
- [x] 10.2 Render the one-time pack, visually distinguished from recurring, stating what it grants.
- [x] 10.3 CTAs point at the app's account screen — the commercial page starts no checkout.
- [x] 10.4 Update the generated `Product`/`Offer` structured data to cover one-time products.
- [x] 10.5 Tests: rendered prices equal catalog values; recurring vs one-time is distinguishable.

## 11. Removing Stripe

- [x] 11.1 Delete `adapters/stripe-billing.ts` and its wiring in `composition.ts`.
- [x] 11.2 Drop `stripe` from `apps/api/package.json`; refresh the lockfile.
- [x] 11.3 Update `testing/in-memory-meter.ts` — no `BillingPort`, no `commit`.
- [x] 11.4 Remove the Stripe row from `metering.spec.ts` and any Stripe mention in `main.ts`
      comments.

## 12. Configuration and deploy

- [x] 12.1 Bind `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID` as Functions v2
      secrets; all resolved at call time. Set in Secret Manager (v1 each) and added to the
      `secrets:` array in `main.ts`. Note the consequence, recorded in that file's comment: a bound
      secret must exist with a version or the deploy fails, so these are now a deploy prerequisite
      for this project even though the code still treats payment as optional.
- [x] 12.2 Add `PAYPAL_ENV` (default `sandbox`) and the plan-id mapping to the non-secret config
      copied by the packaging target.
- [x] 12.3 CI: write the payment config into `apps/api/.env.deploy` for prod deploys; unset values
      produce a `::warning::`, never a failure — the API must serve every other route.
- [x] 12.4 Register the production webhook destination at PayPal once, against the stable function
      URL. Do not register preview channels. Registered `3FB34112J82737147` →
      `https://api-vj3vuqcllq-uc.a.run.app/payments/webhook` for the six handled event types, using
      **sandbox** credentials against the production API — a deliberate pre-launch choice while
      there are no users. Re-registering with live credentials mints a NEW webhook id, and any
      subscription records written from sandbox traffic are not real; see the README.
- [x] 12.5 Verify the packaged artifact boots with the payment config present and with it absent.

## 13. Documentation and roadmap

- [x] 13.1 Renumber `pii-retention-deletion` 25 → 26, `template-gallery-export` 26 → 27,
      `latex-render-service` 27 → 28. ROADMAP-only — none of the three has a change directory yet,
      so there is no `.openspec.yaml` to renumber. Cross-references renumbered in the same pass
      (including two stale `#24`s that pointed at retention from before #24 became observability).
- [x] 13.2 Add the `payments-checkout` row at #25 with its capability list and summary.
- [x] 13.3 Update the ROADMAP ownership table: `PaymentPort` → PayPal adapter, `SubscriptionStore`,
      `PurchaseStore` owned here; the `UsageMeter` → Stripe row becomes Firestore counters + credit
      balance.
- [x] 13.4 Update `openspec/config.yaml`: the stack table's Billing row becomes Payments — PayPal
      (subscriptions + one-time) behind a port — and the conventions line names PayPal, not Stripe.
- [x] 13.5 Extend `pii-retention-deletion` (#26) scope: account deletion cancels a live
      subscription, and the proposal states which financial fields survive deletion and why.

## 14. Verification

- [x] 14.1 `nx run-many -t lint typecheck test build` clean across every affected project.
- [x] 14.2 `openspec validate payments-checkout --strict` passes.
- [ ] 14.3 End-to-end against the PayPal **sandbox**: subscribe, verify the cap rises; buy a single
      resume, verify the credit lands and is spent only after the allowance; cancel, verify access
      holds to period end.
- [ ] 14.4 Redeliver a sandbox webhook from PayPal's dashboard and confirm no double-apply.
