import {
  MANUAL_PROVIDER,
  type PaymentEvent,
  type PaymentPort,
  type SubscriptionStore,
} from '@resumegraph/core';
import type { ApplyPaymentEvent } from './apply.js';

/**
 * Stops the provider billing a subscription a refund ended.
 *
 * A refund returns money; it does not cancel the subscription at the
 * provider, which would charge the account — now on Free — at its next
 * renewal. So once the record is ended by a refund (`refunded_at`), the
 * provider is told to cancel, and the record is marked `billing_stopped_at`
 * when it confirms. Until then it is retried: by the provider redelivering
 * the refund (the caller throws, the webhook answers 500) and by every
 * reconcile sweep (`listBillingToStop`). Cancelling twice is harmless.
 */
export function makeStopRefundedBilling(
  port: PaymentPort,
  subscriptions: SubscriptionStore,
  now: () => Date = () => new Date(),
) {
  return async (uid: string): Promise<void> => {
    const subscription = await subscriptions.get(uid);
    if (
      !subscription ||
      subscription.status !== 'ended' ||
      !subscription.refunded_at ||
      subscription.billing_stopped_at ||
      subscription.provider === MANUAL_PROVIDER
    ) {
      return;
    }
    await port.cancelSubscription(
      subscription.provider_subscription_id,
      'refunded',
    );
    await subscriptions.upsert({
      ...subscription,
      billing_stopped_at: now().toISOString(),
    });
  };
}

export type StopRefundedBilling = ReturnType<typeof makeStopRefundedBilling>;

/**
 * `apply`, followed for every refund by `stop` — whether or not the refund was
 * newly applied, so a redelivery retries a stop that failed the first time.
 */
export function stoppingRefundedBilling(
  apply: ApplyPaymentEvent,
  stop: StopRefundedBilling,
): ApplyPaymentEvent {
  return async (event: PaymentEvent) => {
    const applied = await apply(event);
    if (event.kind === 'payment_refunded') await stop(event.owner_id);
    return applied;
  };
}
