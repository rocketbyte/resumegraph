/**
 * Subscribe PayPal's webhook to every notification the API acts on.
 *
 * The list is `PAYPAL_WEBHOOK_EVENTS`, the same one `readWebhook` handles and
 * the reconcile sweep checks, so the three cannot drift apart. Idempotent: it
 * finds the webhook pointing at `--url`, adds the event types it is missing
 * (keeping any extra ones), or creates it when there is none.
 *
 * A COMMAND, like `sync-payment-plans`, never a startup hook: changing what a
 * live merchant account notifies is an operator's decision.
 *
 *   pnpm nx run api:sync-payment-webhook -- --url <api base url> [--dry-run | --check]
 *
 *   --url       the deployed API's base URL; `/payments/webhook` is appended.
 *   --dry-run   read everything, change nothing; print what would be done.
 *   --check     like --dry-run, and exit 1 when anything is missing.
 *
 * Needs PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID and
 * PAYPAL_ENV. A newly created webhook has a new id: set it as
 * PAYPAL_WEBHOOK_ID, or every notification fails verification.
 */
import {
  createPayPalClient,
  readPayPalConfig,
} from '../adapters/paypal/client.js';
import { PAYPAL_WEBHOOK_EVENTS } from '../adapters/paypal/payments.js';

interface PayPalWebhook {
  id: string;
  url: string;
  event_types: { name: string }[];
}

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const CHECK = flag('--check');
const DRY_RUN = CHECK || flag('--dry-run');
const base = args[args.indexOf('--url') + 1];

async function main(): Promise<void> {
  const config = readPayPalConfig();
  if (!config) {
    console.error(
      'PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_WEBHOOK_ID must be set.',
    );
    process.exitCode = 1;
    return;
  }
  if (!args.includes('--url') || !base?.startsWith('https://')) {
    console.error('--url <https://api base url> is required.');
    process.exitCode = 1;
    return;
  }
  const url = `${base.replace(/\/+$/, '')}/payments/webhook`;
  const live = !config.baseUrl.includes('sandbox');
  console.log(
    `webhook ${url} on ${live ? 'LIVE' : 'SANDBOX'}${DRY_RUN ? ' (nothing is changed)' : ''}\n`,
  );

  const client = createPayPalClient(config);
  const { webhooks = [] } = await client.request<{
    webhooks?: PayPalWebhook[];
  }>('GET', '/v1/notifications/webhooks');
  for (const other of webhooks.filter((w) => w.url !== url)) {
    console.log(`note: another webhook ${other.id} points at ${other.url}`);
  }

  const hook = webhooks.find((w) => w.url === url);
  let problems = 0;

  if (!hook) {
    problems++;
    console.log(
      `no webhook points here: would create one with ${PAYPAL_WEBHOOK_EVENTS.length} event types`,
    );
    if (!DRY_RUN) {
      const created = await client.request<PayPalWebhook>(
        'POST',
        '/v1/notifications/webhooks',
        {
          url,
          event_types: PAYPAL_WEBHOOK_EVENTS.map((name) => ({ name })),
        },
      );
      console.log(`created ${created.id}: set PAYPAL_WEBHOOK_ID to it`);
    }
  } else {
    const held = hook.event_types.map((t) => t.name);
    const missing = held.includes('*')
      ? []
      : PAYPAL_WEBHOOK_EVENTS.filter((name) => !held.includes(name));
    if (hook.id !== config.webhookId) {
      problems++;
      console.log(
        `PAYPAL_WEBHOOK_ID is not ${hook.id}, the webhook pointing here: notifications fail verification`,
      );
    }
    if (missing.length === 0) {
      console.log(`${hook.id}: every event type is subscribed`);
    } else {
      problems++;
      console.log(`${hook.id} is missing: ${missing.join(', ')}`);
      if (!DRY_RUN) {
        await client.request('PATCH', `/v1/notifications/webhooks/${hook.id}`, [
          {
            op: 'replace',
            path: '/event_types',
            value: [...held, ...missing].map((name) => ({ name })),
          },
        ]);
        console.log(`${hook.id}: subscribed ${missing.length} event types`);
      }
    }
  }

  if (CHECK && problems > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
