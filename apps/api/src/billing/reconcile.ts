import type {
  PaymentPort,
  Subscription,
  SubscriptionStore,
} from '@resumegraph/core';
import type { ApplyPaymentEvent } from '../payments/apply.js';

const INTERVAL_MS = 10 * 60_000;
const MAX_TRACKED = 5_000;

/**
 * How a missed notification stops being permanent: a record past its period
 * end is re-read from the provider, as a snapshot, and applied like any other
 * event.
 *
 * Throttled per account. While the provider is still retrying a failed charge
 * its next billing date stays in the past, and without the throttle every
 * `GET /usage` in that window would call the provider. Per instance, which is
 * enough: the point is bounding the calls, not counting them exactly.
 */
export function createReconciler(
  port: PaymentPort,
  apply: ApplyPaymentEvent,
  subscriptions: SubscriptionStore,
  now: () => number = Date.now,
) {
  const lastSynced = new Map<string, number>();

  return async (subscription: Subscription): Promise<Subscription | null> => {
    const at = now();
    const last = lastSynced.get(subscription.uid);
    if (last !== undefined && at - last < INTERVAL_MS) return subscription;

    if (lastSynced.size >= MAX_TRACKED) lastSynced.clear();
    lastSynced.set(subscription.uid, at);

    const event = await port.syncSubscription(
      subscription.provider_subscription_id,
    );
    if (!event || event.owner_id !== subscription.uid) return subscription;
    await apply(event);
    return subscriptions.get(subscription.uid);
  };
}
