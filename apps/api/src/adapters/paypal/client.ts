/**
 * Minimal PayPal REST client.
 *
 * No SDK, deliberately. `@paypal/paypal-server-sdk` does not cover the
 * Subscriptions API at all, so recurring — the larger half of this feature —
 * would be raw HTTP regardless. One transport for both beats an SDK for the
 * smaller half plus hand-rolled HTTP for the bigger one.
 *
 * Credentials are read at CALL time, never captured at construction. Functions v2
 * executes module load during deploy-time discovery, when no secret is bound; a
 * key read at construction is captured as `undefined` and the deployed function
 * fails on every request while appearing to deploy cleanly (#12's rule).
 */

const LIVE = 'https://api-m.paypal.com';
const SANDBOX = 'https://api-m.sandbox.paypal.com';

export interface PayPalConfig {
  clientId: string;
  clientSecret: string;
  webhookId: string;
  baseUrl: string;
}

/**
 * Resolve configuration from the environment, or null when payment is not
 * configured. Null is a supported state: the API serves every other route and
 * only purchase routes report themselves unavailable.
 *
 * The environment defaults to **sandbox**. A deployment that forgets to declare
 * itself must not transact against a live merchant account.
 */
export function readPayPalConfig(
  env: NodeJS.ProcessEnv = process.env,
): PayPalConfig | null {
  const clientId = env['PAYPAL_CLIENT_ID'];
  const clientSecret = env['PAYPAL_CLIENT_SECRET'];
  const webhookId = env['PAYPAL_WEBHOOK_ID'];
  if (!clientId || !clientSecret || !webhookId) return null;
  return {
    clientId,
    clientSecret,
    webhookId,
    baseUrl: env['PAYPAL_ENV'] === 'live' ? LIVE : SANDBOX,
  };
}

/**
 * Provider plan id per catalog plan AND term. Configuration — never catalog data.
 *
 * Keyed `plan:term` because a provider plan carries its own billing interval and
 * amount: monthly, quarterly and annual Pro are three plans at PayPal even
 * though they are one plan here.
 *
 * `starter` is retired from sale — nobody new can buy it — but its id stays
 * configurable so the subscriptions that still renew against it keep resolving.
 */
export function readPlanIdMap(
  env: NodeJS.ProcessEnv = process.env,
): Record<string, string | undefined> {
  return {
    'pro:monthly': env['PAYPAL_PLAN_ID_PRO_MONTHLY'],
    'pro:quarterly': env['PAYPAL_PLAN_ID_PRO_QUARTERLY'],
    'pro:annual': env['PAYPAL_PLAN_ID_PRO_ANNUAL'],
    'starter:monthly': env['PAYPAL_PLAN_ID_STARTER'],
    /*
     * Referral plans (#160): the same plan and term, first cycle discounted.
     * Optional — a term without one is sold at its normal price to everyone.
     */
    'pro:monthly:referral': env['PAYPAL_PLAN_ID_PRO_MONTHLY_REFERRAL'],
    'pro:quarterly:referral': env['PAYPAL_PLAN_ID_PRO_QUARTERLY_REFERRAL'],
    'pro:annual:referral': env['PAYPAL_PLAN_ID_PRO_ANNUAL_REFERRAL'],
    'pro:monthly:referral:half':
      env['PAYPAL_PLAN_ID_PRO_MONTHLY_REFERRAL_HALF'],
    'pro:quarterly:referral:half':
      env['PAYPAL_PLAN_ID_PRO_QUARTERLY_REFERRAL_HALF'],
    'pro:annual:referral:half': env['PAYPAL_PLAN_ID_PRO_ANNUAL_REFERRAL_HALF'],
  };
}

export class PayPalError extends Error {
  constructor(
    readonly status: number,
    readonly body: string,
    path: string,
  ) {
    super(`paypal ${path} failed: ${status}`);
    this.name = 'PayPalError';
  }
}

interface TokenCache {
  token: string;
  expiresAt: number;
}

export interface PayPalClient {
  /**
   * A `string` body is sent through **verbatim**. Webhook verification is a
   * signature over the bytes PayPal sent, so that request has to embed the
   * original notification unparsed — re-serializing it would reorder keys and
   * change spacing and fail the check.
   */
  request<T>(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<T>;
  config: PayPalConfig;
}

export function createPayPalClient(config: PayPalConfig): PayPalClient {
  // Cached in-process across warm invocations. PayPal's tokens last ~9 hours;
  // a cold start pays for one and every request after it does not.
  let cache: TokenCache | null = null;

  async function token(): Promise<string> {
    if (cache && cache.expiresAt > Date.now() + 60_000) return cache.token;

    const basic = Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString('base64');
    const res = await fetch(`${config.baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (!res.ok) {
      throw new PayPalError(res.status, await res.text(), '/v1/oauth2/token');
    }
    const json = (await res.json()) as {
      access_token: string;
      expires_in: number;
    };
    cache = {
      token: json.access_token,
      expiresAt: Date.now() + json.expires_in * 1000,
    };
    return cache.token;
  }

  return {
    config,
    async request<T>(
      method: 'GET' | 'POST' | 'PATCH',
      path: string,
      body?: unknown,
      headers: Record<string, string> = {},
    ): Promise<T> {
      const res = await fetch(`${config.baseUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${await token()}`,
          'Content-Type': 'application/json',
          ...headers,
        },
        body:
          body === undefined
            ? undefined
            : typeof body === 'string'
              ? body
              : JSON.stringify(body),
      });
      if (!res.ok) throw new PayPalError(res.status, await res.text(), path);
      // 204 on cancel; nothing to parse.
      if (res.status === 204) return undefined as T;
      return (await res.json()) as T;
    },
  };
}
