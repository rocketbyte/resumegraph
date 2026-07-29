import {
  packDetails,
  planDetails,
  PriceMismatchError,
  WebhookVerificationError,
  type Checkout,
  type CheckoutRequest,
  type PackId,
  type PaymentEvent,
  type PaymentPort,
  type PlanId,
} from '@cvgs/core';
import { PayPalError, type PayPalClient } from './client.js';

export const PAYPAL = 'paypal';

/**
 * `PaymentPort` over PayPal — Subscriptions v1 for recurring, Orders v2 for
 * one-time.
 *
 * This file is the boundary. Every PayPal event name, link relation, and id
 * format stops here; what crosses inward is a `PaymentEvent` from the domain's
 * own closed union. A second provider is another file shaped like this one.
 */

interface Link {
  href: string;
  rel: string;
}

function approvalUrl(links: Link[] = []): string {
  const link = links.find(
    (l) => l.rel === 'approve' || l.rel === 'payer-action',
  );
  if (!link) throw new Error('paypal returned no approval link');
  return link.href;
}

/**
 * Deterministic event ids.
 *
 * The buyer's return and the provider's notification describe the same outcome
 * and must collide, so whichever lands second changes nothing. Derived from the
 * provider reference plus the resulting state rather than from PayPal's own
 * `event.id`, which the return path never sees.
 */
const eventId = (kind: string, reference: string, state: string): string =>
  `${kind}:${reference}:${state}`;

/**
 * A one-time order carries `uid:pack` in `custom_id`; a subscription carries just
 * the uid, because its plan is recoverable from `plan_id`. An order's amount
 * alone would not identify the pack once two packs share a price.
 */
const encodeOrderRef = (uid: string, pack: PackId): string => `${uid}:${pack}`;

function decodeOrderRef(
  custom_id: string | undefined,
): { uid: string; pack: PackId } | null {
  const [uid, pack] = (custom_id ?? '').split(':');
  if (!uid || !pack) return null;
  return { uid, pack: pack as PackId };
}

export function createPayPalPayments(
  client: PayPalClient,
  planIds: Record<string, string | undefined>,
): PaymentPort {
  function providerPlanId(plan: PlanId): string {
    const id = planIds[plan];
    if (!id) throw new Error(`no provider plan configured for ${plan}`);
    return id;
  }

  /** Reverse lookup for notifications, which name PayPal's plan id, not ours. */
  function catalogPlan(providerId: string): PlanId | null {
    const hit = Object.entries(planIds).find(([, id]) => id === providerId);
    return hit ? (hit[0] as PlanId) : null;
  }

  /**
   * Refuse when the provider would charge something other than the advertised
   * price. Provider plan ids are configuration, so the two CAN drift; this is
   * what makes shipping that drift impossible rather than merely unlikely.
   */
  async function assertPriceMatches(plan: PlanId): Promise<void> {
    const catalog = planDetails(plan);
    const remote = await client.request<PayPalPlan>(
      'GET',
      `/v1/billing/plans/${providerPlanId(plan)}`,
    );

    const regular = remote.billing_cycles?.find(
      (c) => c.tenure_type === 'REGULAR',
    );
    const price = regular?.pricing_scheme?.fixed_price;
    const cents = Math.round(Number(price?.value ?? 'NaN') * 100);
    const currency = price?.currency_code ?? 'unknown';

    if (
      !Number.isFinite(cents) ||
      cents !== catalog.price_cents ||
      currency !== catalog.currency
    ) {
      throw new PriceMismatchError(
        catalog.price_cents,
        Number.isFinite(cents) ? cents : -1,
        currency,
      );
    }
  }

  function activationEvent(sub: PayPalSubscription): PaymentEvent | null {
    const plan = catalogPlan(sub.plan_id);
    if (!plan || !sub.custom_id) return null;
    return {
      kind: 'subscription_activated',
      event_id: eventId('sub', sub.id, 'active'),
      owner_id: sub.custom_id,
      plan,
      provider_subscription_id: sub.id,
      current_period_end: sub.billing_info?.next_billing_time,
    };
  }

  function captureEvent(
    capture: PayPalCapture,
    custom_id: string | undefined,
  ): PaymentEvent | null {
    const ref = decodeOrderRef(custom_id);
    if (!ref) return null;
    const pack = packDetails(ref.pack);
    return {
      kind: 'credits_purchased',
      event_id: eventId('cap', capture.id, 'completed'),
      owner_id: ref.uid,
      pack: ref.pack,
      credits: pack.credits,
      amount_cents: Math.round(Number(capture.amount?.value ?? '0') * 100),
      provider_reference: capture.id,
    };
  }

  return {
    async createCheckout(request: CheckoutRequest): Promise<Checkout> {
      if (request.item.kind === 'subscription') {
        const plan = request.item.plan;
        await assertPriceMatches(plan);

        const created = await client.request<{ id: string; links: Link[] }>(
          'POST',
          '/v1/billing/subscriptions',
          {
            plan_id: providerPlanId(plan),
            // The uid, echoed back on every notification. This is what makes a
            // pending-checkout table unnecessary.
            custom_id: request.owner_id,
            application_context: {
              return_url: request.return_url,
              cancel_url: request.cancel_url,
              user_action: 'SUBSCRIBE_NOW',
              shipping_preference: 'NO_SHIPPING',
            },
          },
          {
            'PayPal-Request-Id': `sub-${request.owner_id}-${plan}-${Date.now()}`,
          },
        );
        return {
          reference: created.id,
          approval_url: approvalUrl(created.links),
        };
      }

      const packId = request.item.pack;
      const pack = packDetails(packId);
      const created = await client.request<{ id: string; links: Link[] }>(
        'POST',
        '/v2/checkout/orders',
        {
          intent: 'CAPTURE',
          purchase_units: [
            {
              custom_id: encodeOrderRef(request.owner_id, packId),
              description: pack.name,
              amount: {
                currency_code: pack.currency,
                value: (pack.price_cents / 100).toFixed(2),
              },
            },
          ],
          application_context: {
            return_url: request.return_url,
            cancel_url: request.cancel_url,
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
          },
        },
        {
          'PayPal-Request-Id': `ord-${request.owner_id}-${packId}-${Date.now()}`,
        },
      );
      return {
        reference: created.id,
        approval_url: approvalUrl(created.links),
      };
    },

    /**
     * Read the current state of an approved checkout. PayPal subscription ids
     * start with `I-`; anything else is an order.
     */
    async confirm(reference: string): Promise<PaymentEvent | null> {
      if (reference.startsWith('I-')) {
        const sub = await client.request<PayPalSubscription>(
          'GET',
          `/v1/billing/subscriptions/${reference}`,
        );
        return sub.status === 'ACTIVE' ? activationEvent(sub) : null;
      }

      let order = await client.request<PayPalOrder>(
        'GET',
        `/v2/checkout/orders/${reference}`,
      );

      /*
       * The buyer approved and nobody has captured yet — capture now, so a
       * returning buyer is entitled immediately rather than whenever the
       * notification lands. The request id makes a concurrent webhook-driven
       * capture idempotent at PayPal's end.
       */
      if (order.status === 'APPROVED') {
        order = await client.request<PayPalOrder>(
          'POST',
          `/v2/checkout/orders/${reference}/capture`,
          {},
          { 'PayPal-Request-Id': `cap-${reference}` },
        );
      }
      if (order.status !== 'COMPLETED') return null;

      const unit = order.purchase_units?.[0];
      const capture = unit?.payments?.captures?.[0];
      return capture ? captureEvent(capture, unit?.custom_id) : null;
    },

    async cancelSubscription(providerSubscriptionId: string): Promise<void> {
      await client.request(
        'POST',
        `/v1/billing/subscriptions/${providerSubscriptionId}/cancel`,
        { reason: 'cancelled by the account owner' },
      );
    },

    async readWebhook(
      raw: string,
      headers: Record<string, string>,
    ): Promise<PaymentEvent | null> {
      const header = (name: string): string => headers[name] ?? '';

      /*
       * A request missing any signature header is a forgery, and it is answered
       * WITHOUT asking PayPal. Two reasons, both learned by probing the deployed
       * artifact: the round-trip is pure waste on traffic that cannot possibly
       * verify, and PayPal answers a malformed verification request with a 400,
       * which would surface here as an infrastructure fault rather than a failed
       * verification — a 500, a Sentry report, and 25 redeliveries for every
       * curl anyone points at this route.
       */
      const SIGNATURE_HEADERS = [
        'paypal-auth-algo',
        'paypal-cert-url',
        'paypal-transmission-id',
        'paypal-transmission-sig',
        'paypal-transmission-time',
      ];
      if (SIGNATURE_HEADERS.some((name) => !header(name))) {
        throw new WebhookVerificationError('missing signature headers');
      }

      /*
       * `webhook_event` must be the notification EXACTLY as received: the
       * signature is over those bytes, and `JSON.parse` then `JSON.stringify`
       * reorders keys and changes spacing and fails verification. So the
       * verification body is assembled as a string with `raw` spliced in
       * untouched, and the client passes a string body through verbatim.
       */
      const verificationBody =
        '{"auth_algo":' +
        JSON.stringify(header('paypal-auth-algo')) +
        ',"cert_url":' +
        JSON.stringify(header('paypal-cert-url')) +
        ',"transmission_id":' +
        JSON.stringify(header('paypal-transmission-id')) +
        ',"transmission_sig":' +
        JSON.stringify(header('paypal-transmission-sig')) +
        ',"transmission_time":' +
        JSON.stringify(header('paypal-transmission-time')) +
        ',"webhook_id":' +
        JSON.stringify(client.config.webhookId) +
        ',"webhook_event":' +
        raw +
        '}';

      let verdict: { verification_status?: string };
      try {
        verdict = await client.request<{ verification_status?: string }>(
          'POST',
          '/v1/notifications/verify-webhook-signature',
          verificationBody,
        );
      } catch (error) {
        /*
         * A 4xx means PayPal rejected the verification REQUEST — headers that
         * are present but malformed, or a body that is not a notification. That
         * is a failed verification, not an outage, and it must answer 401 rather
         * than 500. A 5xx or a network error is a genuine fault: rethrow it so
         * the request 500s, gets reported once, and PayPal retries a real
         * notification we were briefly unable to check.
         */
        if (error instanceof PayPalError && error.status < 500) {
          throw new WebhookVerificationError('verification was rejected');
        }
        throw error;
      }
      if (verdict.verification_status !== 'SUCCESS') {
        throw new WebhookVerificationError();
      }

      let notification: PayPalNotification;
      try {
        notification = JSON.parse(raw) as PayPalNotification;
      } catch {
        // Verified bytes that are not JSON should be impossible; treat it as a
        // failed verification rather than crashing the route.
        throw new WebhookVerificationError('notification was not JSON');
      }

      /*
       * Everything below is a translation table, and the default is `null` —
       * a VERIFIED notification the product does not act on. PayPal fires dozens
       * of types (`PAYMENT.SALE.COMPLETED` on every renewal, `BILLING.
       * SUBSCRIPTION.CREATED` before approval); throwing on them would turn
       * PayPal's own noise into a retry storm against this endpoint.
       */
      switch (notification.event_type) {
        case 'BILLING.SUBSCRIPTION.ACTIVATED': {
          return activationEvent(notification.resource as PayPalSubscription);
        }

        case 'BILLING.SUBSCRIPTION.CANCELLED': {
          const sub = notification.resource as PayPalSubscription;
          if (!sub.custom_id) return null;
          return {
            kind: 'subscription_cancelled',
            event_id: eventId('sub', sub.id, 'cancelled'),
            owner_id: sub.custom_id,
            provider_subscription_id: sub.id,
            effective_at: sub.billing_info?.next_billing_time,
          };
        }

        // Suspended (PayPal gave up on renewals) and expired both mean the
        // account stops being entitled. There is no third state worth modelling.
        case 'BILLING.SUBSCRIPTION.SUSPENDED':
        case 'BILLING.SUBSCRIPTION.EXPIRED': {
          const sub = notification.resource as PayPalSubscription;
          if (!sub.custom_id) return null;
          return {
            kind: 'subscription_ended',
            event_id: eventId('sub', sub.id, 'ended'),
            owner_id: sub.custom_id,
            provider_subscription_id: sub.id,
          };
        }

        case 'PAYMENT.CAPTURE.COMPLETED': {
          const capture = notification.resource as PayPalCapture;
          return captureEvent(capture, capture.custom_id);
        }

        case 'PAYMENT.CAPTURE.REFUNDED': {
          const refund = notification.resource as PayPalCapture;
          const ref = decodeOrderRef(refund.custom_id);
          if (!ref) return null;
          return {
            kind: 'payment_refunded',
            event_id: eventId('ref', refund.id, 'refunded'),
            owner_id: ref.uid,
            provider_reference: refund.id,
          };
        }

        default:
          return null;
      }
    },
  };
}

/* ---------- PayPal response shapes, used only inside this file ---------- */

interface PayPalPlan {
  billing_cycles?: {
    tenure_type?: string;
    pricing_scheme?: {
      fixed_price?: { value?: string; currency_code?: string };
    };
  }[];
}

interface PayPalSubscription {
  id: string;
  status?: string;
  plan_id: string;
  custom_id?: string;
  billing_info?: { next_billing_time?: string };
}

interface PayPalCapture {
  id: string;
  custom_id?: string;
  amount?: { value?: string; currency_code?: string };
}

interface PayPalOrder {
  id: string;
  status: string;
  purchase_units?: {
    custom_id?: string;
    payments?: { captures?: PayPalCapture[] };
  }[];
}

interface PayPalNotification {
  event_type: string;
  resource: unknown;
}
