/**
 * Provision PayPal's product and billing plans from the catalog.
 *
 * This is what "define a plan easily" means when the provider owns plan ids:
 * edit `PLANS` in `libs/core`, run this once, paste the printed ids into
 * configuration. Idempotent — it creates what is missing and `PATCH`es a price
 * that drifted, so running it twice is safe.
 *
 * Deliberately a COMMAND, not a startup hook. Creating billing plans as a side
 * effect of a cold start is how a misconfigured preview deploy invents products
 * inside a live merchant account.
 *
 *   pnpm nx run api:sync-payment-plans
 */
import { formatPrice, isPurchasablePlan, PLANS, type PlanId } from '@cvgs/core';
import {
  createPayPalClient,
  readPayPalConfig,
  type PayPalClient,
} from '../adapters/paypal/client.js';

const PRODUCT_NAME = 'ResumeGraph';
const PRODUCT_ID_ENV = 'PAYPAL_PRODUCT_ID';

interface PayPalPlan {
  id: string;
  name: string;
  status: string;
  billing_cycles?: {
    tenure_type?: string;
    pricing_scheme?: {
      fixed_price?: { value?: string; currency_code?: string };
    };
  }[];
}

/** The catalog's own name for a plan, used to recognize it at the provider. */
const planName = (id: PlanId): string => `ResumeGraph ${PLANS[id].name}`;

async function ensureProduct(client: PayPalClient): Promise<string> {
  const configured = process.env[PRODUCT_ID_ENV];
  if (configured) return configured;

  const created = await client.request<{ id: string }>(
    'POST',
    '/v1/catalogs/products',
    {
      name: PRODUCT_NAME,
      description: 'Interview-grounded resume tailoring',
      type: 'SERVICE',
      category: 'SOFTWARE',
    },
  );
  console.log(`created product ${created.id}`);
  console.log(`  set ${PRODUCT_ID_ENV}=${created.id} to reuse it next time`);
  return created.id;
}

async function existingPlans(client: PayPalClient, productId: string) {
  const page = await client.request<{ plans?: PayPalPlan[] }>(
    'GET',
    `/v1/billing/plans?product_id=${productId}&page_size=20`,
  );
  return page.plans ?? [];
}

/**
 * The current price of an existing plan, in cents.
 *
 * Fetched per plan rather than read from the list: `GET /v1/billing/plans`
 * returns only id/name/status/description and **omits `billing_cycles`
 * entirely**, so reading the price from the list yields null for every plan and
 * makes the sync think each one has drifted. It then tries to reprice to the
 * value already stored, which PayPal rejects with a 422
 * (`PRICING_SCHEME_INVALID_AMOUNT`, "the amount entered should be different").
 * One extra call per plan, on a manual command.
 *
 * Compared numerically, never as strings: PayPal stores `"20.0"` where the
 * catalog would render `"20.00"`.
 */
async function priceOf(
  client: PayPalClient,
  planId: string,
): Promise<number | null> {
  const plan = await client.request<PayPalPlan>(
    'GET',
    `/v1/billing/plans/${planId}`,
  );
  const regular = plan.billing_cycles?.find((c) => c.tenure_type === 'REGULAR');
  const value = regular?.pricing_scheme?.fixed_price?.value;
  if (value === undefined) return null;
  const cents = Math.round(Number(value) * 100);
  return Number.isFinite(cents) ? cents : null;
}

async function syncPlan(
  client: PayPalClient,
  productId: string,
  planId: PlanId,
  existing: PayPalPlan[],
): Promise<void> {
  const catalog = PLANS[planId];
  const name = planName(planId);
  const match = existing.find((p) => p.name === name);

  if (match) {
    const current = await priceOf(client, match.id);
    if (current === catalog.price_cents) {
      console.log(
        `${planId}: ${match.id} (unchanged, ${formatPrice(catalog.price_cents)})`,
      );
    } else if (current === null) {
      // The plan exists but its price could not be read. Repricing blind could
      // overwrite something deliberate, so say so and change nothing.
      console.log(
        `${planId}: ${match.id} (price unreadable — left alone; check it in the dashboard)`,
      );
    } else {
      // The price drifted. Push the catalog's value — the catalog is what the
      // marketing page and the account screen advertise, so it is the authority.
      await client.request(
        'POST',
        `/v1/billing/plans/${match.id}/update-pricing-schemes`,
        {
          pricing_schemes: [
            {
              billing_cycle_sequence: 1,
              pricing_scheme: {
                fixed_price: {
                  value: (catalog.price_cents / 100).toFixed(2),
                  currency_code: catalog.currency,
                },
              },
            },
          ],
        },
      );
      console.log(
        `${planId}: ${match.id} (repriced ${formatPrice(current)} → ${formatPrice(catalog.price_cents)})`,
      );
    }
    console.log(`  PAYPAL_PLAN_ID_${planId.toUpperCase()}=${match.id}`);
    return;
  }

  const created = await client.request<{ id: string }>(
    'POST',
    '/v1/billing/plans',
    {
      product_id: productId,
      name,
      description: catalog.includes[0],
      status: 'ACTIVE',
      billing_cycles: [
        {
          frequency: { interval_unit: 'MONTH', interval_count: 1 },
          tenure_type: 'REGULAR',
          sequence: 1,
          // 0 = until cancelled.
          total_cycles: 0,
          pricing_scheme: {
            fixed_price: {
              value: (catalog.price_cents / 100).toFixed(2),
              currency_code: catalog.currency,
            },
          },
        },
      ],
      payment_preferences: {
        auto_bill_outstanding: true,
        setup_fee_failure_action: 'CANCEL',
        payment_failure_threshold: 3,
      },
    },
  );
  console.log(
    `${planId}: ${created.id} (created, ${formatPrice(catalog.price_cents)})`,
  );
  console.log(`  PAYPAL_PLAN_ID_${planId.toUpperCase()}=${created.id}`);
}

async function main(): Promise<void> {
  const config = readPayPalConfig();
  if (!config) {
    console.error(
      'PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_WEBHOOK_ID must be set.',
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `syncing plans against ${config.baseUrl.includes('sandbox') ? 'SANDBOX' : 'LIVE'}\n`,
  );

  const client = createPayPalClient(config);
  const productId = await ensureProduct(client);
  const existing = await existingPlans(client, productId);

  // Only the purchasable ones. Free is the absence of a subscription, so there
  // is nothing at the provider for it to be.
  const paid = (Object.keys(PLANS) as PlanId[]).filter(isPurchasablePlan);
  for (const planId of paid) {
    await syncPlan(client, productId, planId, existing);
  }

  console.log(
    '\nOne-time packs need no provider plan — an order carries its amount inline.',
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
