import { Hono } from 'hono';
import {
  UnmappedPaymentNotificationError,
  WebhookVerificationError,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';

/**
 * The provider's callback — the API's **one unauthenticated route**.
 *
 * PayPal has no Firebase session, so authorization is a signature over the exact
 * bytes it sent. Two things this route must never stop doing:
 *
 * 1. **Read the body as text and verify before parsing.** The signature covers
 *    the received bytes; `JSON.parse` then `JSON.stringify` reorders keys and
 *    changes spacing and fails verification. Nothing may consume the body first.
 * 2. **Answer 2xx for anything verified**, including an event already applied and
 *    an event type we ignore. The provider retries a non-2xx up to 25 times over
 *    3 days, so a 500 on an unrecognized type is a self-inflicted retry storm.
 *
 * Registered separately from the authenticated routes rather than through an
 * exclusion list, so "which routes skip auth" is answered by looking at where
 * they are mounted rather than by reading a matcher a later refactor can widen.
 */
export function paymentsWebhookRoutes(deps: ApiDeps): Hono {
  const r = new Hono();

  r.post('/payments/webhook', async (c) => {
    const payments = deps.payments;
    // Not configured: nothing can have been registered at a provider, so this is
    // a stray request. 503 rather than 500 — it is a state, not a fault.
    if (!payments) return c.json({ error: 'payment_unavailable' }, 503);

    const raw = await c.req.text();
    const headers: Record<string, string> = {};
    c.req.raw.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    try {
      const event = await payments.port.readWebhook(raw, headers);
      // `null` is a verified notification we do not act on — most of PayPal's
      // traffic. Acknowledged, so it is not redelivered for three days.
      if (event) await payments.apply(event);
      return c.body(null, 204);
    } catch (error) {
      if (error instanceof WebhookVerificationError) {
        /*
         * A bare 401. Deliberately NOT reported: this endpoint is
         * internet-facing and unauthenticated, so anyone who finds it can
         * generate unlimited invalid signatures, and reporting each one hands
         * them a way to exhaust the error quota that real failures need.
         */
        return c.body(null, 401);
      }
      if (error instanceof UnmappedPaymentNotificationError) {
        /*
         * Verified, of a type we act on, and not applicable. Reported either
         * way — a dropped notification is how somebody pays and never gets
         * the plan. An unknown plan is configuration: refused, so the
         * provider redelivers it once the configuration is fixed. No owner
         * will never change, so it is acknowledged.
         */
        const retryable = error.reason === 'unknown_plan';
        const reference = await deps.reportFailure(error, {
          process: 'payment.webhook',
          step: `${error.notification_type}:${error.reason}`,
          ...(retryable && { retry: 'provider' as const }),
        });
        return retryable
          ? c.json(
              {
                error: 'unmapped_notification',
                ...(reference && { reference }),
              },
              500,
            )
          : c.body(null, 204);
      }
      /*
       * A genuine fault — provider outage, our bug. Answered 500 so the
       * provider redelivers, and audited as such: the event is the provider's
       * to resend, and the record says it failed here and how often.
       */
      const reference = await deps.reportFailure(error, {
        process: 'payment.webhook',
        retry: 'provider',
      });
      return c.json(
        { error: 'internal_error', ...(reference && { reference }) },
        500,
      );
    }
  });

  return r;
}
