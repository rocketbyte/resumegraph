# payments-checkout

Accept one-time and recurring payments behind a provider-agnostic port; PayPal first.

## Turning payments on

The API runs fine with none of this configured — purchase routes answer `503
payment_unavailable` and every other route is unaffected. That is a supported
state, not a broken one, which is why nothing below is a deploy prerequisite.

### 1. Create a PayPal app

At <https://developer.paypal.com/dashboard/applications> create a REST app and
note its **Client ID** and **Secret**. Do this in **Sandbox** first — the whole
flow is testable there with a sandbox buyer account.

### 2. Provision the plans from the catalog

Plans live in `libs/core/src/lib/plans.ts`. PayPal assigns its own ids for them,
so one command bridges the two:

```sh
PAYPAL_CLIENT_ID=... PAYPAL_CLIENT_SECRET=... PAYPAL_WEBHOOK_ID=placeholder \
  pnpm nx run api:sync-payment-plans
```

It prints a `PAYPAL_PLAN_ID_*` line per paid tier. It is idempotent: run it again
after changing a price and it repricies the existing plan rather than creating a
second one. It never runs at startup — creating billing plans as a side effect of
a cold start is how a misconfigured preview invents products in a live account.

One-time packs need no provisioning; an order carries its amount inline.

### 3. Register the webhook

In the dashboard, add a webhook pointing at the deployed function:

```
https://<your-function-host>/payments/webhook
```

Subscribe to: `BILLING.SUBSCRIPTION.ACTIVATED`, `.CANCELLED`, `.SUSPENDED`,
`.EXPIRED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`. Note the
**Webhook ID** — signature verification needs it.

Do **not** register a preview channel. Previews share the deployed API, and a
preview receiving live notifications would apply real purchases from unmerged code.

### 4. Configure

Secrets (Secret Manager), then add them to the `secrets:` array in `main.ts`:

```sh
firebase functions:secrets:set PAYPAL_CLIENT_ID
firebase functions:secrets:set PAYPAL_CLIENT_SECRET
firebase functions:secrets:set PAYPAL_WEBHOOK_ID
```

Non-secret (repo variables for CI, or `apps/api/.env.deploy` by hand):

| Variable                 | Meaning                                               |
| ------------------------ | ----------------------------------------------------- |
| `PAYPAL_ENV`             | `live` for the real account; unset/anything = sandbox |
| `PAYPAL_PLAN_ID_STARTER` | from step 2                                           |
| `PAYPAL_PLAN_ID_PRO`     | from step 2                                           |
| `PAYPAL_PRODUCT_ID`      | optional; reuses the catalog product across syncs     |
| `CVGS_APP_URL`           | where PayPal returns the buyer                        |

`PAYPAL_ENV` defaults to sandbox deliberately: a deployment that forgets to
declare itself must not transact against a live merchant account.

## Changing a price

Edit `PLANS` in `libs/core`, then re-run the sync command. Until you do, checkout
**refuses** with `price_mismatch` naming both figures — the marketing page and
the account screen render the catalog, so a provider charging something else
would mean advertising a price the product does not honor.

## Current state: sandbox credentials against production

Deliberate, while there are no users. It is the only way to exercise the full
loop — approval, webhook, entitlement — without standing up a second environment.

Two things this implies, and they matter at launch:

- **Any subscription or purchase record written now is not real money.** Before
  going live, clear `subscriptions`, `purchases` and `payment_events` in
  Firestore, or real accounts inherit sandbox entitlements.
- **Going live mints a new webhook id.** Live and sandbox are separate PayPal
  environments: new app credentials, new plan ids (re-run the sync), and a new
  webhook registration. Set `PAYPAL_ENV=live` last, after all three are in place —
  a live environment pointed at sandbox plan ids fails checkout with
  `price_mismatch`, which is the guard working, not a bug.

## What this deliberately does not do

Tax, invoicing, dunning, proration, or a second currency. PayPal sends the
receipt, retries the failed renewal, and handles the dispute; when it gives up it
sends `BILLING.SUBSCRIPTION.EXPIRED` and the account drops to free.
