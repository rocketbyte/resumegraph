import { randomUUID } from 'node:crypto';
import {
  BRAND_NAME,
  CREDITS,
  creditsAmountCents,
  discountedCents,
  discountPercent,
  type DiscountTier,
  planDetails,
  planTerms,
  PaymentDeclinedError,
  PriceMismatchError,
  UnmappedPaymentNotificationError,
  WebhookVerificationError,
  type BillingTerm,
  type Checkout,
  type CheckoutRequest,
  type PaymentEvent,
  type PaymentPort,
  type PlanId,
  type SubscriptionStatus,
  type TermChange,
  type TermChangeRequest,
} from '@resumegraph/core';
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

/**
 * The issuer's verdict on a 3-D Secure challenge, when there was one.
 *
 * `undefined` means no challenge took place — not that one failed. Only an
 * explicit 'N' (failed) or 'R' (rejected) is the issuer disowning the payment.
 */
function authenticationOf(order: PayPalOrder): string | undefined {
  return order.payment_source?.card?.authentication_result?.three_d_secure
    ?.authentication_status;
}

/**
 * Whether a failed request is a 422 naming `issue`.
 *
 * PayPal reports business outcomes of a capture this way, and two of them are
 * not faults: `INSTRUMENT_DECLINED` (the buyer's card or balance was refused,
 * and another one can still pay) and `ORDER_ALREADY_CAPTURED` (a concurrent
 * confirm got there first).
 */
function hasIssue(error: unknown, issue: string): boolean {
  if (!(error instanceof PayPalError) || error.status !== 422) return false;
  try {
    const body = JSON.parse(error.body) as { details?: { issue?: string }[] };
    return body.details?.some((d) => d.issue === issue) ?? false;
  } catch {
    return false;
  }
}

function approvalUrl(links: Link[] = []): string {
  const link = links.find(
    (l) => l.rel === 'approve' || l.rel === 'payer-action',
  );
  if (!link) throw new Error('paypal returned no approval link');
  return link.href;
}

const centsOf = (value: string | undefined): number =>
  Math.round(Number(value ?? 'NaN') * 100);

/** The capture a refund reverses, named by the refund's `up` link. */
function capturedIdOf(refund: PayPalRefund): string | undefined {
  const up = refund.links?.find((l) => l.rel === 'up')?.href;
  return up?.match(/\/captures\/([^/?]+)/)?.[1];
}

/**
 * The provider's subscription statuses, in the lifecycle's own words. Null for
 * the pre-approval states, which no record describes.
 */
function lifecycleStatus(sub: PayPalSubscription): SubscriptionStatus | null {
  switch (sub.status) {
    case 'ACTIVE':
      return (sub.billing_info?.failed_payments_count ?? 0) > 0
        ? 'past_due'
        : 'active';
    case 'SUSPENDED':
      return 'suspended';
    case 'CANCELLED':
      return 'cancelled';
    case 'EXPIRED':
      return 'ended';
    default:
      return null;
  }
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
 * A credit order carries `uid:quantity` in `custom_id`; a subscription carries
 * just the uid, because its plan and term are recoverable from `plan_id`.
 *
 * The quantity has to travel here rather than be inferred from the amount: it is
 * what the buyer is owed, and deriving it by dividing the captured amount by the
 * unit price would silently change every past purchase the day the unit price
 * moves.
 */
const encodeOrderRef = (uid: string, quantity: number): string =>
  `${uid}:${quantity}`;

function decodeOrderRef(
  custom_id: string | undefined,
): { uid: string; quantity: number } | null {
  const [uid, raw] = (custom_id ?? '').split(':');
  const quantity = Number(raw);
  if (!uid || !Number.isInteger(quantity) || quantity <= 0) return null;
  return { uid, quantity };
}

/**
 * Provider plan ids are keyed by plan AND term — each term is its own PayPal
 * plan. A referral plan (#160) adds the discount tier: the same plan and term
 * with a first cycle at the full (`:referral`) or half (`:referral:half`)
 * discount, so the reverse lookup reads `plan:term` from any of them.
 */
const planKey = (
  plan: PlanId,
  term: BillingTerm,
  tier?: DiscountTier,
): string =>
  `${plan}:${term}${tier === 'full' ? ':referral' : tier === 'half' ? ':referral:half' : ''}`;

/**
 * Every notification type `readWebhook` acts on — the one list the webhook
 * must be subscribed to. The provisioning command subscribes exactly these and
 * the reconcile sweep reports any the registered webhook is missing, so adding
 * a case below without adding it here is caught in production, not by a buyer.
 */
export const PAYPAL_WEBHOOK_EVENTS = [
  'BILLING.SUBSCRIPTION.ACTIVATED',
  'BILLING.SUBSCRIPTION.UPDATED',
  'BILLING.SUBSCRIPTION.CANCELLED',
  'BILLING.SUBSCRIPTION.SUSPENDED',
  'BILLING.SUBSCRIPTION.EXPIRED',
  'BILLING.SUBSCRIPTION.PAYMENT.FAILED',
  'PAYMENT.SALE.COMPLETED',
  'PAYMENT.SALE.REFUNDED',
  'PAYMENT.SALE.REVERSED',
  'PAYMENT.CAPTURE.COMPLETED',
  'PAYMENT.CAPTURE.REFUNDED',
  'PAYMENT.CAPTURE.REVERSED',
] as const;

export function createPayPalPayments(
  client: PayPalClient,
  planIds: Record<string, string | undefined>,
): PaymentPort {
  function providerPlanId(
    plan: PlanId,
    term: BillingTerm,
    tier?: DiscountTier,
  ): string {
    const id = planIds[planKey(plan, term, tier)];
    if (!id) {
      throw new Error(
        `no provider plan configured for ${plan} ${term}${tier ? ` referral ${tier}` : ''}`,
      );
    }
    return id;
  }

  /** Reverse lookup for notifications, which name PayPal's plan id, not ours. */
  function catalogPlan(
    providerId: string,
  ): { plan: PlanId; term: BillingTerm } | null {
    const hit = Object.entries(planIds).find(([, id]) => id === providerId);
    if (!hit) return null;
    const [plan, term] = hit[0].split(':');
    return { plan: plan as PlanId, term: term as BillingTerm };
  }

  /**
   * Refuse when the provider would charge something other than the advertised
   * price. Provider plan ids are configuration, so the two CAN drift; this is
   * what makes shipping that drift impossible rather than merely unlikely.
   */
  async function assertPriceMatches(
    plan: PlanId,
    term: BillingTerm,
    tier?: DiscountTier,
  ): Promise<void> {
    const catalog = planDetails(plan);
    /*
     * Compare against the TERM'S billed amount, not a per-month rate. An annual
     * plan checked against a monthly price mismatches every time and would
     * refuse every legitimate purchase.
     */
    const expected =
      planTerms(plan)?.[term]?.billed_cents ?? catalog.price_cents;
    const remote = await client.request<PayPalPlan>(
      'GET',
      `/v1/billing/plans/${providerPlanId(plan, term, tier)}`,
    );

    const check = (tenure: 'REGULAR' | 'TRIAL', cents: number): void => {
      const cycle = remote.billing_cycles?.find(
        (c) => c.tenure_type === tenure,
      );
      const price = cycle?.pricing_scheme?.fixed_price;
      const charged = Math.round(Number(price?.value ?? 'NaN') * 100);
      const currency = price?.currency_code ?? 'unknown';
      if (
        !Number.isFinite(charged) ||
        charged !== cents ||
        currency !== catalog.currency
      ) {
        throw new PriceMismatchError(
          cents,
          Number.isFinite(charged) ? charged : -1,
          currency,
        );
      }
    };

    check('REGULAR', expected);
    /*
     * A referral plan's first cycle is the discount (#160). Both prices are
     * checked: a discounted first payment on a plan that then renews at the
     * wrong price is the same failure this guard exists for.
     */
    if (tier) {
      const first = discountedCents(expected, discountPercent(term, tier));
      check('TRIAL', first);
      const trial = remote.billing_cycles?.find(
        (c) => c.tenure_type === 'TRIAL',
      );
      // Discounted once, not for every renewal: a trial of any other length
      // charges a price nobody advertised.
      if (trial?.total_cycles !== 1) {
        throw new PriceMismatchError(first, -1, catalog.currency);
      }
    }
  }

  function activationEvent(sub: PayPalSubscription): PaymentEvent | null {
    const matched = catalogPlan(sub.plan_id);
    if (!matched || !sub.custom_id) return null;
    return {
      kind: 'subscription_activated',
      event_id: eventId('sub', sub.id, 'active'),
      owner_id: sub.custom_id,
      plan: matched.plan,
      term: matched.term,
      provider_subscription_id: sub.id,
      current_period_end: sub.billing_info?.next_billing_time,
    };
  }

  /**
   * The term a subscription was revised onto, as the provider reports it.
   *
   * Keyed by provider plan AND the subscription's `update_time`: a subscriber
   * who goes monthly → quarterly → monthly must record the last move, which a
   * key of the plan alone would dismiss as a replay of the first.
   */
  function termScheduledEvent(sub: PayPalSubscription): PaymentEvent | null {
    const matched = catalogPlan(sub.plan_id);
    if (sub.status !== 'ACTIVE' || !matched || !sub.custom_id) return null;
    return {
      kind: 'subscription_term_change_scheduled',
      event_id: eventId(
        'sub',
        sub.id,
        `plan:${sub.plan_id}:${sub.update_time ?? 'unknown'}`,
      ),
      owner_id: sub.custom_id,
      term: matched.term,
      provider_subscription_id: sub.id,
    };
  }

  /**
   * A charge on a subscription. Keyed by the provider's payment id, which the
   * return (through the transaction list) and the notification both see.
   */
  function paymentEvent(
    sub: PayPalSubscription,
    payment: { id: string; value?: string; currency_code?: string },
  ): PaymentEvent | null {
    const matched = catalogPlan(sub.plan_id);
    if (!matched || !sub.custom_id) return null;
    return {
      kind: 'subscription_payment_received',
      event_id: eventId('sale', payment.id, 'completed'),
      owner_id: sub.custom_id,
      provider_subscription_id: sub.id,
      plan: matched.plan,
      term: matched.term,
      amount_cents: centsOf(payment.value),
      currency: payment.currency_code ?? 'unknown',
      provider_reference: payment.id,
      current_period_end: sub.billing_info?.next_billing_time,
    };
  }

  function syncEvent(sub: PayPalSubscription): PaymentEvent | null {
    const status = lifecycleStatus(sub);
    if (!status || !sub.custom_id) return null;
    const next = sub.billing_info?.next_billing_time;
    return {
      kind: 'subscription_synced',
      event_id: eventId('sub', sub.id, `sync:${status}:${next ?? 'none'}`),
      owner_id: sub.custom_id,
      provider_subscription_id: sub.id,
      status,
      current_period_end: next,
    };
  }

  function cancelledEvent(sub: PayPalSubscription): PaymentEvent | null {
    if (!sub.custom_id) return null;
    return {
      kind: 'subscription_cancelled',
      event_id: eventId('sub', sub.id, 'cancelled'),
      owner_id: sub.custom_id,
      provider_subscription_id: sub.id,
      effective_at: sub.billing_info?.next_billing_time,
    };
  }

  const getSubscription = (id: string) =>
    client.request<PayPalSubscription>(
      'GET',
      `/v1/billing/subscriptions/${id}`,
    );

  /**
   * Payments already taken on a subscription, so the buyer's return records
   * the first charge under the same id its notification will carry.
   *
   * Best-effort: the list can lag the activation by seconds, and a failure here
   * must not cost the buyer the activation. The notification backstops both.
   */
  async function completedPayments(
    sub: PayPalSubscription,
  ): Promise<PaymentEvent[]> {
    const since = new Date(
      Date.parse(sub.start_time ?? sub.create_time ?? '') || Date.now(),
    );
    since.setUTCDate(since.getUTCDate() - 1);
    const query = new URLSearchParams({
      start_time: since.toISOString(),
      end_time: new Date().toISOString(),
    });
    try {
      const { transactions = [] } = await client.request<{
        transactions?: PayPalTransaction[];
      }>('GET', `/v1/billing/subscriptions/${sub.id}/transactions?${query}`);
      /*
       * A partially refunded payment still counts as paid. A refunded one is
       * recorded, then refunded — so a refund whose notification was lost
       * still takes back what the payment bought. The refund's event id is
       * the sale's, not the refund's (which this listing does not give);
       * applying a refund twice changes nothing.
       */
      return transactions.flatMap((t): PaymentEvent[] => {
        if (
          !['COMPLETED', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(
            t.status ?? '',
          )
        ) {
          return [];
        }
        const paid = paymentEvent(sub, {
          id: t.id,
          ...t.amount_with_breakdown?.gross_amount,
        });
        if (!paid) return [];
        if (t.status !== 'REFUNDED' || !sub.custom_id) return [paid];
        return [
          paid,
          {
            kind: 'payment_refunded',
            event_id: eventId('ref', `sale-${t.id}`, 'refunded'),
            owner_id: sub.custom_id,
            provider_reference: t.id,
          },
        ];
      });
    } catch {
      return [];
    }
  }

  /** A subscription sale, and the subscription it belongs to. */
  async function saleSubscription(
    saleId: string,
  ): Promise<{ sale: PayPalSale; sub: PayPalSubscription | null }> {
    const sale = await client.request<PayPalSale>(
      'GET',
      `/v1/payments/sale/${saleId}`,
    );
    return {
      sale,
      sub: sale.billing_agreement_id
        ? await getSubscription(sale.billing_agreement_id)
        : null,
    };
  }

  /**
   * A refund that leaves part of the payment with us — a goodwill gesture —
   * takes nothing back: only a full refund or a reversal (chargeback) reverts
   * what the payment bought.
   */
  const PARTIAL = new Set(['partially_refunded', 'PARTIALLY_REFUNDED']);

  function captureEvent(
    capture: PayPalCapture,
    custom_id: string | undefined,
  ): PaymentEvent | null {
    const ref = decodeOrderRef(custom_id);
    if (!ref) return null;
    return {
      kind: 'credits_purchased',
      event_id: eventId('cap', capture.id, 'completed'),
      owner_id: ref.uid,
      credits: ref.quantity,
      amount_cents: Math.round(Number(capture.amount?.value ?? '0') * 100),
      provider_reference: capture.id,
    };
  }

  return {
    offersReferralDiscount(item, tier) {
      // An order carries its amount, so credits can always be discounted.
      if (item.kind === 'credits') return true;
      return Boolean(planIds[planKey(item.plan, item.term, tier)]);
    },

    async createCheckout(request: CheckoutRequest): Promise<Checkout> {
      const tier = request.referral_discount;
      if (request.item.kind === 'subscription') {
        const { plan, term } = request.item;
        await assertPriceMatches(plan, term, tier);

        const created = await client.request<{ id: string; links: Link[] }>(
          'POST',
          '/v1/billing/subscriptions',
          {
            plan_id: providerPlanId(plan, term, tier),
            // The uid, echoed back on every notification. This is what makes a
            // pending-checkout table unnecessary.
            custom_id: request.owner_id,
            application_context: {
              /*
               * Names the merchant on the provider's own hosted pages. Absent,
               * a buyer who leaves for the guest card form sees a bare card
               * form that never says who they are paying.
               */
              brand_name: BRAND_NAME,
              return_url: request.return_url,
              cancel_url: request.cancel_url,
              // Makes the provider say "subscribe", not "pay now".
              user_action: 'SUBSCRIBE_NOW',
              shipping_preference: 'NO_SHIPPING',
            },
          },
          {
            'PayPal-Request-Id': `sub-${request.owner_id}-${plan}-${term}${tier ? `-ref-${tier}` : ''}-${Date.now()}`,
          },
        );
        return {
          reference: created.id,
          approval_url: approvalUrl(created.links),
        };
      }

      /*
       * The amount is computed HERE, from the catalog and the quantity. The
       * request carries a quantity and never a total — a total supplied by the
       * client is a discount waiting to be typed by hand.
       */
      const quantity = request.item.quantity;
      const full = creditsAmountCents(quantity);
      const amountCents = tier
        ? discountedCents(full, discountPercent('credits', tier))
        : full;
      const created = await client.request<{ id: string; links: Link[] }>(
        'POST',
        '/v2/checkout/orders',
        {
          intent: 'CAPTURE',
          purchase_units: [
            {
              custom_id: encodeOrderRef(request.owner_id, quantity),
              description: `${quantity} × ${CREDITS.grants}`,
              amount: {
                currency_code: CREDITS.currency,
                value: (amountCents / 100).toFixed(2),
              },
            },
          ],
          application_context: {
            brand_name: BRAND_NAME,
            return_url: request.return_url,
            cancel_url: request.cancel_url,
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
          },
        },
        {
          'PayPal-Request-Id': `ord-${request.owner_id}-${quantity}-${Date.now()}`,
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
    async confirm(reference: string): Promise<PaymentEvent[]> {
      if (reference.startsWith('I-')) {
        const sub = await getSubscription(reference);
        const activation = sub.status === 'ACTIVE' && activationEvent(sub);
        if (!activation) return [];
        return [activation, ...(await completedPayments(sub))];
      }

      let order = await client.request<PayPalOrder>(
        'GET',
        `/v2/checkout/orders/${reference}`,
      );

      /*
       * The buyer approved and nobody has captured yet — capture now, so a
       * returning buyer is entitled immediately rather than whenever the
       * notification lands.
       */
      if (order.status === 'APPROVED') {
        /*
         * Refuse to take the money when the ISSUER actively said this was not
         * the cardholder.
         *
         * 3-D Secure runs by default (`SCA_WHEN_REQUIRED`), so a challenge
         * happens wherever a regional mandate demands it. What the default does
         * NOT do is decide what to make of the answer, and the two unhappy
         * answers are very different:
         *
         *   - authentication FAILED ('N') or was REJECTED ('R') — the issuer is
         *     saying this is not the cardholder. Capturing anyway is capturing a
         *     transaction the issuer already disowned.
         *   - liability did not shift — the payment is legitimate but a
         *     chargeback would land on us. That is a business risk, not a
         *     fraud signal, so it is recorded and allowed rather than refused.
         *
         * Checked HERE and not in the browser: the client reports a
         * `liabilityShift` too, but a value the payer's own page supplies is
         * exactly the value an attacker controls.
         */
        const auth = authenticationOf(order);
        if (auth === 'N' || auth === 'R') return [];

        /*
         * A request id per ATTEMPT, not per order. A declined order can be
         * approved again with another funding source, and a fixed id could have
         * PayPal replay the declined response to that retry. Two confirms
         * racing on one approval are instead settled by PayPal refusing the
         * second capture, below.
         */
        try {
          order = await client.request<PayPalOrder>(
            'POST',
            `/v2/checkout/orders/${reference}/capture`,
            {},
            {
              'PayPal-Request-Id': `cap-${reference}-${randomUUID()}`,
              /*
               * The default answer is minimal and omits `custom_id` — the
               * account and quantity the credits are owed to. Without it a
               * capture that took the money would confirm as nothing.
               */
              Prefer: 'return=representation',
            },
          );
        } catch (error) {
          if (hasIssue(error, 'INSTRUMENT_DECLINED')) {
            throw new PaymentDeclinedError();
          }
          if (!hasIssue(error, 'ORDER_ALREADY_CAPTURED')) throw error;
          // The other confirm won. Its capture is the outcome to report, and
          // it yields the same event id, so applying it twice changes nothing.
          order = await client.request<PayPalOrder>(
            'GET',
            `/v2/checkout/orders/${reference}`,
          );
        }
      }
      if (order.status !== 'COMPLETED') return [];

      let unit = order.purchase_units?.[0];
      if (!unit?.custom_id) {
        order = await client.request<PayPalOrder>(
          'GET',
          `/v2/checkout/orders/${reference}`,
        );
        unit = order.purchase_units?.[0];
      }
      const capture = unit?.payments?.captures?.[0];
      const event = capture && captureEvent(capture, unit?.custom_id);
      return event ? [event] : [];
    },

    async changeTerm(request: TermChangeRequest): Promise<TermChange> {
      const { plan, term } = request;
      await assertPriceMatches(plan, term);

      /*
       * `revise`, not a new subscription: one subscription, one reference, and
       * PayPal bills the new plan from the next cycle. It must be a plan of
       * the same PayPal product, which every term of ours is.
       */
      const revised = await client.request<{ links?: Link[] }>(
        'POST',
        `/v1/billing/subscriptions/${request.provider_subscription_id}/revise`,
        {
          plan_id: providerPlanId(plan, term),
          application_context: {
            brand_name: BRAND_NAME,
            return_url: request.return_url,
            cancel_url: request.cancel_url,
            shipping_preference: 'NO_SHIPPING',
          },
        },
      );
      /*
       * A buyer paying with a PayPal account must re-consent; a subscription
       * paid directly by card needs no consent and returns no link, and is
       * already revised.
       */
      const approve = revised.links?.find((l) => l.rel === 'approve');
      return approve ? { approval_url: approve.href } : {};
    },

    async confirmTermChange(
      providerSubscriptionId: string,
    ): Promise<PaymentEvent | null> {
      return termScheduledEvent(await getSubscription(providerSubscriptionId));
    },

    async syncSubscription(
      providerSubscriptionId: string,
    ): Promise<PaymentEvent[] | null> {
      let sub: PayPalSubscription;
      try {
        sub = await getSubscription(providerSubscriptionId);
      } catch (error) {
        // Unknown to the provider: the caller reports it.
        if (error instanceof PayPalError && error.status === 404) return null;
        throw error;
      }
      const state = syncEvent(sub);
      /*
       * The payments too: a renewal whose notification was lost is otherwise
       * never recorded as a purchase, and a referral never earns on it.
       */
      return [...(state ? [state] : []), ...(await completedPayments(sub))];
    },

    async notificationGaps(): Promise<string[]> {
      let hook: { url?: string; event_types?: { name: string }[] };
      try {
        hook = await client.request(
          'GET',
          `/v1/notifications/webhooks/${client.config.webhookId}`,
        );
      } catch (error) {
        if (error instanceof PayPalError && error.status === 404) {
          return ['not_registered'];
        }
        throw error;
      }
      const types = new Set((hook.event_types ?? []).map((t) => t.name));
      if (types.has('*')) return [];
      return PAYPAL_WEBHOOK_EVENTS.filter((type) => !types.has(type)).map(
        (type) => `missing:${type}`,
      );
    },

    async cancelSubscription(
      providerSubscriptionId: string,
      reason: 'owner' | 'refunded' = 'owner',
    ): Promise<PaymentEvent | null> {
      try {
        await client.request(
          'POST',
          `/v1/billing/subscriptions/${providerSubscriptionId}/cancel`,
          {
            reason:
              reason === 'refunded'
                ? 'payment refunded'
                : 'cancelled by the account owner',
          },
        );
      } catch (error) {
        // Already cancelled or expired: what was asked for already holds.
        if (!hasIssue(error, 'SUBSCRIPTION_STATUS_INVALID')) throw error;
      }
      return cancelledEvent(await getSubscription(providerSubscriptionId));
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
      /*
       * A notification of a type acted on that cannot be applied is raised,
       * never dropped (`UnmappedPaymentNotificationError`): an unknown plan is
       * configuration to fix, and the route reports it either way.
       */
      const unmapped = (reason: 'unknown_plan' | 'no_owner') =>
        new UnmappedPaymentNotificationError(reason, notification.event_type);
      const mapped = (
        event: PaymentEvent | null,
        sub: PayPalSubscription,
      ): PaymentEvent => {
        if (event) return event;
        throw unmapped(sub.custom_id ? 'unknown_plan' : 'no_owner');
      };

      switch (notification.event_type) {
        case 'BILLING.SUBSCRIPTION.ACTIVATED': {
          const sub = notification.resource as PayPalSubscription;
          return mapped(activationEvent(sub), sub);
        }

        /*
         * Raised for any update, a revision among them. Re-read rather than
         * trust the payload: a retried notification can describe a state the
         * subscription has since left. An unrelated update reports the plan
         * already held, which schedules nothing.
         */
        case 'BILLING.SUBSCRIPTION.UPDATED': {
          const sub = notification.resource as PayPalSubscription;
          return termScheduledEvent(await getSubscription(sub.id));
        }

        case 'BILLING.SUBSCRIPTION.CANCELLED': {
          const sub = notification.resource as PayPalSubscription;
          return mapped(cancelledEvent(sub), sub);
        }

        /*
         * Suspended is NOT ended: the provider stopped charging after
         * repeated failures, and the subscription can still be recovered.
         */
        case 'BILLING.SUBSCRIPTION.SUSPENDED': {
          const sub = notification.resource as PayPalSubscription;
          if (!sub.custom_id) throw unmapped('no_owner');
          return {
            kind: 'subscription_suspended',
            event_id: eventId(
              'sub',
              sub.id,
              `suspended:${sub.status_update_time ?? sub.update_time ?? 'unknown'}`,
            ),
            owner_id: sub.custom_id,
            provider_subscription_id: sub.id,
          };
        }

        case 'BILLING.SUBSCRIPTION.EXPIRED': {
          const sub = notification.resource as PayPalSubscription;
          if (!sub.custom_id) throw unmapped('no_owner');
          return {
            kind: 'subscription_ended',
            event_id: eventId('sub', sub.id, 'ended'),
            owner_id: sub.custom_id,
            provider_subscription_id: sub.id,
          };
        }

        case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED': {
          const sub = notification.resource as PayPalSubscription;
          if (!sub.custom_id) throw unmapped('no_owner');
          const failed = sub.billing_info?.last_failed_payment;
          return {
            kind: 'subscription_payment_failed',
            event_id: eventId(
              'sub',
              sub.id,
              `failed:${failed?.time ?? sub.update_time ?? 'unknown'}`,
            ),
            owner_id: sub.custom_id,
            provider_subscription_id: sub.id,
            retry_at: failed?.next_payment_retry_time,
          };
        }

        /*
         * A charge on a subscription — the first one or a renewal. The sale
         * names its subscription in `billing_agreement_id`; the account, the
         * plan and the next period are read from the subscription itself,
         * since the sale's own `custom` echo is undocumented.
         */
        case 'PAYMENT.SALE.COMPLETED': {
          const sale = notification.resource as PayPalSale;
          if (!sale.billing_agreement_id) return null;
          const sub = await getSubscription(sale.billing_agreement_id);
          return mapped(
            paymentEvent(sub, {
              id: sale.id,
              value: sale.amount?.total,
              currency_code: sale.amount?.currency,
            }),
            sub,
          );
        }

        case 'PAYMENT.SALE.REFUNDED':
        case 'PAYMENT.SALE.REVERSED': {
          const resource = notification.resource as PayPalSale & {
            sale_id?: string;
          };
          // A refund names its sale; a reversal IS the sale.
          const saleId = resource.sale_id ?? resource.id;
          const { sale, sub } = await saleSubscription(saleId);
          // Not a subscription sale: nothing this product sold.
          if (!sub) return null;
          if (PARTIAL.has(sale.state ?? '')) return null;
          if (!sub.custom_id) throw unmapped('no_owner');
          return {
            kind: 'payment_refunded',
            event_id: eventId('ref', resource.id, 'refunded'),
            owner_id: sub.custom_id,
            provider_reference: saleId,
          };
        }

        case 'PAYMENT.CAPTURE.COMPLETED': {
          const capture = notification.resource as PayPalCapture;
          const event = captureEvent(capture, capture.custom_id);
          if (!event) throw unmapped('no_owner');
          return event;
        }

        /*
         * The purchase was recorded under the CAPTURE's id, so a refund must
         * resolve to that — not to its own id, which matches nothing. The
         * account is read from the capture, where the provider echoes it.
         */
        case 'PAYMENT.CAPTURE.REFUNDED':
        case 'PAYMENT.CAPTURE.REVERSED': {
          const resource = notification.resource as PayPalRefund;
          const captureId = capturedIdOf(resource) ?? resource.id;
          const capture = await client.request<PayPalCapture>(
            'GET',
            `/v2/payments/captures/${captureId}`,
          );
          const ref = decodeOrderRef(capture.custom_id);
          if (!ref) throw unmapped('no_owner');
          if (PARTIAL.has(capture.status ?? '')) return null;
          return {
            kind: 'payment_refunded',
            event_id: eventId('ref', resource.id, 'refunded'),
            owner_id: ref.uid,
            provider_reference: captureId,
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
    total_cycles?: number;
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
  start_time?: string;
  create_time?: string;
  /** When the subscription last changed — a revision moves it. */
  update_time?: string;
  status_update_time?: string;
  billing_info?: {
    next_billing_time?: string;
    failed_payments_count?: number;
    last_failed_payment?: { time?: string; next_payment_retry_time?: string };
  };
}

interface PayPalTransaction {
  id: string;
  status?: string;
  time?: string;
  amount_with_breakdown?: {
    gross_amount?: { value?: string; currency_code?: string };
  };
}

/** A Payments v1 sale — how a subscription charge is reported. */
interface PayPalSale {
  id: string;
  /** `completed`, `partially_refunded`, `refunded`, `reversed`, … */
  state?: string;
  billing_agreement_id?: string;
  amount?: { total?: string; currency?: string };
}

interface PayPalRefund {
  id: string;
  links?: Link[];
}

interface PayPalCapture {
  id: string;
  /** `COMPLETED`, `PARTIALLY_REFUNDED`, `REFUNDED`, … */
  status?: string;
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
  /*
   * Present only when the card was actually challenged. Absent means no
   * challenge was required, which is an ordinary outcome and not a failure.
   */
  payment_source?: {
    card?: {
      authentication_result?: {
        liability_shift?: string;
        three_d_secure?: {
          enrollment_status?: string;
          authentication_status?: string;
        };
      };
    };
  };
}

interface PayPalNotification {
  event_type: string;
  resource: unknown;
}
