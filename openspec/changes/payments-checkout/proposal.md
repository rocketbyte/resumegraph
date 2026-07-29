# Proposal: payments-checkout

## Why

The product prices itself and cannot be bought. `PLANS` carries a price per plan, the marketing
page renders it, and the account screen says in plain words that billing is not connected — which
is the honest thing to say and also the reason there is no revenue. `usage/{uid}.plan` is the field
that decides whether a user gets 3 resumes or 100, and nothing in the system can ever move it off
`free`.

What exists in the direction of money points at the wrong model. `BillingPort` reports **metered
runs** to Stripe, one meter event per run — a usage-based design for a product that sells monthly
allowances up front. It has also never executed: `STRIPE_SECRET_KEY` is unset in every environment,
so `noopBilling` is what runs, and the adapter has never made a request. Building a second payment
abstraction beside it would leave two, one of them dead.

This change takes money: recurring subscriptions and one-time purchases, behind a port the domain
defines, with PayPal as the first adapter.

## What Changes

- **NEW** `payments` capability — a provider-agnostic `PaymentPort` in `libs/core` covering the
  four things a payment provider must do: start a checkout, confirm an approved one, cancel a
  subscription, and turn a signed provider webhook into a **normalized domain event**. No provider
  type crosses into the domain, so a second provider is an adapter plus a config mapping.
- **NEW** the PayPal adapter (`apps/api`), over the REST API directly — Subscriptions v1 for
  recurring, Orders v2 for one-time. PayPal's Node SDK does not cover Subscriptions at all, so an
  SDK here would buy an OAuth token helper and force raw HTTP for the half that matters.
- **NEW** `POST /payments/webhook`, the one **unauthenticated** route in the API: PayPal calls it,
  and a signature over the raw body is what authorizes it. Idempotent by recorded provider event
  id, because PayPal retries a non-2xx up to 25 times over 3 days.
- **NEW** a checked-in, idempotent **plan-sync command** that provisions the provider's product and
  billing plans from the catalog and prints the ids to configure. This is what "define a plan
  easily" means when the provider owns plan ids: edit the catalog, run one command.
- **MODIFIED** the catalog becomes three subscription tiers — Free ($0, 3/mo), Starter ($20, 30/mo),
  Pro ($50, 150/mo) — plus a **one-time pack**: a single tailored resume for $2. One-time products
  are a new kind of catalog entry; they grant credits, not a cadence.
- **MODIFIED** the meter draws from the plan allowance first and from a **non-expiring credit
  balance** second, in the same transaction it already uses, so a purchased resume is spent only
  once the month's allowance is gone.
- **MODIFIED** the account screen's payment area stops apologizing and works: change plan, buy a
  single resume, see the credit balance and renewal date, cancel at period end.
- **BREAKING — REMOVED** `BillingPort`, the Stripe adapter, `UsageMeter.commit`, and the `stripe`
  dependency. `commit` existed only to report a metered run; with prepaid allowances there is
  nothing to report, and a method that does nothing is worse than one that is gone.

## Capabilities

### New Capabilities

- `payments`: the provider-agnostic payment port and its normalized event model; checkout for
  subscriptions and one-time purchases; buyer-approval return and signed webhook as two idempotent
  paths to the same state; subscription lifecycle; purchase records; provider plan provisioning
  from the catalog.

### Modified Capabilities

- `billing-plans` (owner #8, last modified by #21): the catalog gains a third subscription tier and
  a **one-time product** kind, plus machine-readable **entitlement grants** held separately from
  the advertised `includes` list. Provider plan ids are configuration, never catalog data. The
  `BillingPort` requirement is **removed**.
- `usage-metering` (owner #8): `reserve` falls back to a credit balance when the plan allowance is
  exhausted, and `release` refunds to whichever source it drew from. The plan the meter enforces
  becomes a projection of the subscription record rather than a field nothing can write. The
  billing-report-on-commit requirement is **removed**.
- `user-preferences` (owner #16, last modified by #21): the disabled billing area becomes the real
  one. Replaces the requirement that it state billing is not connected.
- `marketing-site` (owner #23): the generated pricing section covers one-time products alongside
  subscription tiers, and its call to action leads into checkout.
- `firebase-project` (owner #4, last modified by #24): PayPal credentials reach the function as
  bound secrets, resolved at call time; the webhook route is reachable without a session.

## Impact

- **Owner:** owns `payments`. Modifies five capabilities, each named above with its owner. Owns the
  `PaymentPort` adapter (PayPal) and the new `SubscriptionStore`; both are named here so no later
  change adds a second implementation.
- **Order:** **25**, ahead of `pii-retention-deletion` (25 → 26) and the template/export pair
  (26 → 27, 27 → 28), which are renumbered in the same edit. This does **not** move the pre-launch
  safety gate: retention and account deletion are still required before public launch, and this
  change **adds** to their scope — an account deletion must now also cancel a live subscription.
- **Cost:** **zero change to LLM spend.** No prompt, node, call site, or model-output field is
  touched. What changes is who is allowed to spend: a paid plan raises the cap the meter enforces,
  which is the point.
- **PII:** the system SHALL NOT become a processor of payment data. No card number, no bank detail,
  no payer name, no payer email is received, stored, or logged — PayPal holds the instrument and
  the identity, and the buyer approves on PayPal's own domain. What is stored is the account uid,
  the provider's opaque ids, an amount, a status, and timestamps. Retention: purchase and
  subscription records are financial records, so `pii-retention-deletion` (#26) SHALL cancel the
  live subscription on account deletion and MAY retain a minimal, uid-keyed financial record where
  law requires, stating which fields survive. Observability: provider ids are pseudonymous
  identifiers tied to a person and SHALL NOT be attached to spans; plan id and amount may be.
- **Dependencies:** removes `stripe`. Adds none — the adapter is `fetch` against PayPal's REST API.
- **Secrets:** `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID` as Cloud Functions
  v2 secrets. Non-secret config: the PayPal environment (sandbox/live) and the provider plan-id
  mapping.
