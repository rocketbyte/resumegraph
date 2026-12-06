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
 *
 * Two flags, for running it against an account that already sells:
 *
 *   --referral-only  touch ONLY the referral plans (#160). The base plans are
 *                    neither created nor repriced — repricing a live plan
 *                    changes what its current subscribers pay at renewal — and
 *                    no product is ever created: it is PAYPAL_PRODUCT_ID, or
 *                    the product of the configured PAYPAL_PLAN_ID_PRO_MONTHLY.
 *   --dry-run        read everything, change nothing; print what would be done.
 *
 *   npx jiti apps/api/src/dev/sync-payment-plans.ts --referral-only --dry-run
 */
import {
  BRAND_NAME,
  discountedCents,
  discountPercent,
  DiscountTierSchema,
  type DiscountTier,
  formatPrice,
  planTerms,
  PLANS,
  TERM_MONTHS,
  type BillingTerm,
  type PlanId,
} from '@resumegraph/core';
import {
  createPayPalClient,
  readPayPalConfig,
  type PayPalClient,
} from '../adapters/paypal/client.js';
import { plansLeftAlone, plansToProvision } from './provisioning.js';

const PRODUCT_NAME = BRAND_NAME;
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

/**
 * The catalog's own name for a plan-and-term, used to recognize it at the
 * provider. The term is part of the name because each term is a SEPARATE PayPal
 * plan — they carry different intervals and amounts.
 *
 * This string is the MATCH KEY, not decoration: `syncPlan` finds an existing
 * plan by comparing it. Changing it — including by changing `BRAND_NAME` —
 * makes every existing plan unrecognisable, and the next sync creates a full
 * duplicate set rather than updating them. Rename the plans at the provider in
 * the same change, or do not rename at all.
 */
const planName = (id: PlanId, term: BillingTerm): string =>
  `${BRAND_NAME} ${PLANS[id].name} ${term}`;

/** The env var an operator pastes the resulting id into. */
const envVar = (id: PlanId, term: BillingTerm): string =>
  `PAYPAL_PLAN_ID_${id.toUpperCase()}_${term.toUpperCase()}`;

/** What PayPal should charge, and how often, for one term. */
function cycle(id: PlanId, term: BillingTerm) {
  const months = TERM_MONTHS[term];
  const billed = planTerms(id)?.[term]?.billed_cents ?? PLANS[id].price_cents;
  return { months, billed };
}

const ARGS = new Set(process.argv.slice(2));
const REFERRAL_ONLY = ARGS.has('--referral-only');
const DRY_RUN = ARGS.has('--dry-run');

/** A write to PayPal, or what it would have been under `--dry-run`. */
async function write<T>(
  client: PayPalClient,
  path: string,
  body: unknown,
): Promise<T | null> {
  if (DRY_RUN) return null;
  return client.request<T>('POST', path, body);
}

/**
 * The product to put referral plans under without ever creating one: the
 * configured id, or the product the live monthly plan already belongs to.
 */
async function existingProduct(client: PayPalClient): Promise<string> {
  const configured = process.env[PRODUCT_ID_ENV];
  if (configured) return configured;
  const monthly = process.env[envVar('pro', 'monthly')];
  if (!monthly) {
    throw new Error(
      `--referral-only needs ${PRODUCT_ID_ENV} or ${envVar('pro', 'monthly')} to find the product`,
    );
  }
  const plan = await client.request<{ product_id?: string }>(
    'GET',
    `/v1/billing/plans/${monthly}`,
  );
  if (!plan.product_id) throw new Error(`plan ${monthly} names no product`);
  return plan.product_id;
}

async function ensureProduct(client: PayPalClient): Promise<string> {
  const configured = process.env[PRODUCT_ID_ENV];
  if (configured) return configured;
  if (DRY_RUN)
    throw new Error(`--dry-run would create a product: set ${PRODUCT_ID_ENV}`);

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
  term: BillingTerm,
  existing: PayPalPlan[],
): Promise<void> {
  const catalog = PLANS[planId];
  const { months, billed } = cycle(planId, term);
  const name = planName(planId, term);
  const match = existing.find((p) => p.name === name);
  const label = `${planId} ${term}`;

  if (match) {
    const current = await priceOf(client, match.id);
    if (current === billed) {
      console.log(`${label}: ${match.id} (unchanged, ${formatPrice(billed)})`);
    } else if (current === null) {
      // The plan exists but its price could not be read. Repricing blind could
      // overwrite something deliberate, so say so and change nothing.
      console.log(
        `${label}: ${match.id} (price unreadable — left alone; check it in the dashboard)`,
      );
    } else {
      // The price drifted. Push the catalog's value — the catalog is what the
      // marketing page and the account screen advertise, so it is the authority.
      await write(
        client,
        `/v1/billing/plans/${match.id}/update-pricing-schemes`,
        {
          pricing_schemes: [
            {
              billing_cycle_sequence: 1,
              pricing_scheme: {
                fixed_price: {
                  value: (billed / 100).toFixed(2),
                  currency_code: catalog.currency,
                },
              },
            },
          ],
        },
      );
      console.log(
        `${label}: ${match.id} (${DRY_RUN ? 'would reprice' : 'repriced'} ${formatPrice(current)} → ${formatPrice(billed)})`,
      );
    }
    console.log(`  ${envVar(planId, term)}=${match.id}`);
    return;
  }

  const created = await write<{ id: string }>(client, '/v1/billing/plans', {
    product_id: productId,
    name,
    description: catalog.includes[0],
    status: 'ACTIVE',
    billing_cycles: [
      {
        /*
         * The term's own interval. A quarterly plan bills every 3 months for
         * the whole quarter, which is why each term is a separate provider
         * plan rather than a price variant of one.
         */
        frequency: { interval_unit: 'MONTH', interval_count: months },
        tenure_type: 'REGULAR',
        sequence: 1,
        // 0 = until cancelled.
        total_cycles: 0,
        pricing_scheme: {
          fixed_price: {
            value: (billed / 100).toFixed(2),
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
  });
  if (!created) {
    console.log(`${label}: would create, ${formatPrice(billed)}`);
    return;
  }
  console.log(`${label}: ${created.id} (created, ${formatPrice(billed)})`);
  console.log(`  ${envVar(planId, term)}=${created.id}`);
}

/*
 * Referral plans (#160): the same plan and term, whose FIRST cycle is the
 * referral discount and whose later cycles are the catalog price. Their own
 * name (the match key, as above) and their own env var.
 */
const referralPlanName = (
  id: PlanId,
  term: BillingTerm,
  tier: DiscountTier,
): string => `${planName(id, term)} referral${tier === 'half' ? ' half' : ''}`;
const referralEnvVar = (
  id: PlanId,
  term: BillingTerm,
  tier: DiscountTier,
): string => `${envVar(id, term)}_REFERRAL${tier === 'half' ? '_HALF' : ''}`;

/** The two prices of a referral plan, in cents, or null when unreadable. */
async function referralPricesOf(
  client: PayPalClient,
  planId: string,
): Promise<{ trial: number; regular: number } | null> {
  const plan = await client.request<PayPalPlan>(
    'GET',
    `/v1/billing/plans/${planId}`,
  );
  const cents = (tenure: string): number | null => {
    const value = plan.billing_cycles?.find((c) => c.tenure_type === tenure)
      ?.pricing_scheme?.fixed_price?.value;
    if (value === undefined) return null;
    const n = Math.round(Number(value) * 100);
    return Number.isFinite(n) ? n : null;
  };
  const trial = cents('TRIAL');
  const regular = cents('REGULAR');
  return trial === null || regular === null ? null : { trial, regular };
}

async function syncReferralPlan(
  client: PayPalClient,
  productId: string,
  planId: PlanId,
  term: BillingTerm,
  tier: DiscountTier,
  existing: PayPalPlan[],
): Promise<void> {
  const catalog = PLANS[planId];
  const { months, billed } = cycle(planId, term);
  const percent = discountPercent(term, tier);
  const first = discountedCents(billed, percent);
  const name = referralPlanName(planId, term, tier);
  const match = existing.find((p) => p.name === name);
  const label = `${planId} ${term} referral ${tier}`;
  const money = (cents: number) => ({
    value: (cents / 100).toFixed(2),
    currency_code: catalog.currency,
  });

  if (match) {
    const current = await referralPricesOf(client, match.id);
    if (current && current.trial === first && current.regular === billed) {
      console.log(`${label}: ${match.id} (unchanged)`);
    } else if (!current) {
      console.log(
        `${label}: ${match.id} (prices unreadable — left alone; check it in the dashboard)`,
      );
    } else {
      await write(
        client,
        `/v1/billing/plans/${match.id}/update-pricing-schemes`,
        {
          pricing_schemes: [
            {
              billing_cycle_sequence: 1,
              pricing_scheme: { fixed_price: money(first) },
            },
            {
              billing_cycle_sequence: 2,
              pricing_scheme: { fixed_price: money(billed) },
            },
          ],
        },
      );
      console.log(
        `${label}: ${match.id} (${DRY_RUN ? 'would reprice' : 'repriced'} to ${formatPrice(first)} then ${formatPrice(billed)})`,
      );
    }
    console.log(`  ${referralEnvVar(planId, term, tier)}=${match.id}`);
    return;
  }

  const created = await write<{ id: string }>(client, '/v1/billing/plans', {
    product_id: productId,
    name,
    description: `${catalog.includes[0]} — ${percent}% off the first payment`,
    status: 'ACTIVE',
    billing_cycles: [
      {
        frequency: { interval_unit: 'MONTH', interval_count: months },
        tenure_type: 'TRIAL',
        sequence: 1,
        // Once: only the first payment is discounted.
        total_cycles: 1,
        pricing_scheme: { fixed_price: money(first) },
      },
      {
        frequency: { interval_unit: 'MONTH', interval_count: months },
        tenure_type: 'REGULAR',
        sequence: 2,
        total_cycles: 0,
        pricing_scheme: { fixed_price: money(billed) },
      },
    ],
    payment_preferences: {
      auto_bill_outstanding: true,
      setup_fee_failure_action: 'CANCEL',
      payment_failure_threshold: 3,
    },
  });
  if (!created) {
    console.log(
      `${label}: would create, ${formatPrice(first)} then ${formatPrice(billed)}`,
    );
    return;
  }
  console.log(
    `${label}: ${created.id} (created, ${formatPrice(first)} then ${formatPrice(billed)})`,
  );
  console.log(`  ${referralEnvVar(planId, term, tier)}=${created.id}`);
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
    `syncing ${REFERRAL_ONLY ? 'referral plans only' : 'plans'} against ${config.baseUrl.includes('sandbox') ? 'SANDBOX' : 'LIVE'}${DRY_RUN ? ' (dry run: nothing is changed)' : ''}\n`,
  );

  const client = createPayPalClient(config);
  const productId = REFERRAL_ONLY
    ? await existingProduct(client)
    : await ensureProduct(client);
  console.log(`product ${productId}\n`);
  const existing = await existingPlans(client, productId);

  for (const { plan, term } of plansToProvision()) {
    if (!REFERRAL_ONLY) {
      await syncPlan(client, productId, plan, term, existing);
    }
    for (const tier of DiscountTierSchema.options) {
      await syncReferralPlan(client, productId, plan, term, tier, existing);
    }
  }

  const skipped = plansLeftAlone();
  if (skipped.length) {
    console.log(
      `\nLeft alone (retired, still renewing for existing subscribers): ${skipped.join(', ')}`,
    );
  }

  console.log(
    '\nOn-demand credits need no provider plan — an order carries its amount inline.',
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
