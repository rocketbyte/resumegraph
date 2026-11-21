import {
  MANUAL_PROVIDER,
  SubscriptionReconcileError,
  type PaymentPort,
  type Subscription,
  type SubscriptionStore,
} from '@resumegraph/core';
import type { ApplyPaymentEvent } from '../payments/apply.js';
import type { StopRefundedBilling } from '../payments/refund.js';
import type { ReportFailure, ResolveFailure } from '../failures.js';

const INTERVAL_MS = 10 * 60_000;
const MAX_TRACKED = 5_000;
const SWEEP_PAGE = 100;

/**
 * Re-reads one subscription from the provider and applies what it says: its
 * state, then every completed payment on it. Idempotent end to end — a state
 * already held and a payment already recorded change nothing — so the sweep,
 * a stale read and a webhook can all report the same fact.
 *
 * Every event must belong to the record's own account; one that does not
 * applies nothing at all. A record the provider does not know, or says is
 * another account's, throws `SubscriptionReconcileError`: it cannot be kept
 * current, and skipping it quietly is how a stale entitlement goes unseen.
 */
export function makeSyncSubscription(
  port: PaymentPort,
  apply: ApplyPaymentEvent,
  subscriptions: SubscriptionStore,
) {
  return async (subscription: Subscription): Promise<Subscription | null> => {
    const events = await port.syncSubscription(
      subscription.provider_subscription_id,
    );
    if (events === null) {
      throw new SubscriptionReconcileError('unknown_to_provider');
    }
    if (events.some((event) => event.owner_id !== subscription.uid)) {
      throw new SubscriptionReconcileError('owner_mismatch');
    }
    // In order: the state first, so a payment renews the record it describes.
    for (const event of events) await apply(event);
    return subscriptions.get(subscription.uid);
  };
}

/**
 * How a missed notification stops being permanent on the request path: a
 * record past its period end is re-read from the provider, as a snapshot, and
 * applied like any other event.
 *
 * Throttled per account. While the provider is still retrying a failed charge
 * its next billing date stays in the past, and without the throttle every
 * metered request in that window would call the provider. Per instance, which
 * is enough: the point is bounding the calls, not counting them exactly.
 */
export function createReconciler(
  port: PaymentPort,
  apply: ApplyPaymentEvent,
  subscriptions: SubscriptionStore,
  now: () => number = Date.now,
) {
  const sync = makeSyncSubscription(port, apply, subscriptions);
  const lastSynced = new Map<string, number>();
  return async (subscription: Subscription): Promise<Subscription | null> => {
    const at = now();
    const last = lastSynced.get(subscription.uid);
    if (last !== undefined && at - last < INTERVAL_MS) return subscription;
    if (lastSynced.size >= MAX_TRACKED) lastSynced.clear();
    lastSynced.set(subscription.uid, at);
    return sync(subscription);
  };
}

/** What a sweep did, as counts only. */
export interface ReconcileSweepResult {
  checked: number;
  failed: number;
  gaps: string[];
}

/**
 * The scheduled backstop (`paymentReconcileSweep`): every subscription the
 * provider may still bill is re-read and applied, so a renewal, a failed
 * charge or a cancellation whose notification was lost is recorded within one
 * interval — whether or not its owner comes back, and whatever the webhook's
 * state. Manual grants are held by no provider and are skipped.
 *
 * It also checks the notification setup, and reports a gap as a failure: a
 * webhook that stops listening is otherwise silent.
 *
 * One record failing is reported and retried next sweep (`retry: 'server'`);
 * it does not stop the rest.
 */
export function makeReconcileSweep(deps: {
  port: PaymentPort;
  apply: ApplyPaymentEvent;
  /** Retries telling the provider to stop billing a refunded record. */
  stopBilling?: StopRefundedBilling;
  subscriptions: SubscriptionStore;
  reportFailure: ReportFailure;
  resolveFailure: ResolveFailure;
}) {
  const sync = makeSyncSubscription(deps.port, deps.apply, deps.subscriptions);
  return async (): Promise<ReconcileSweepResult> => {
    const result: ReconcileSweepResult = { checked: 0, failed: 0, gaps: [] };

    try {
      result.gaps = await deps.port.notificationGaps();
    } catch (error) {
      await deps.reportFailure(error, {
        process: 'payment.reconcile',
        step: 'notification_setup',
      });
    }
    if (result.gaps.length > 0) {
      await deps.reportFailure(
        new Error(`payment notifications are not fully subscribed`),
        {
          process: 'payment.reconcile',
          step: `notification_setup:${result.gaps.length}`,
        },
      );
    }

    /*
     * Refunded records the provider has not confirmed it stopped billing:
     * ended, so the open listing below no longer meets them.
     */
    if (deps.stopBilling) {
      for (const refunded of await deps.subscriptions.listBillingToStop(
        SWEEP_PAGE,
      )) {
        result.checked++;
        try {
          await deps.stopBilling(refunded.uid);
        } catch (error) {
          result.failed++;
          await deps.reportFailure(error, {
            process: 'payment.reconcile',
            step: 'stop_billing',
            subjectId: refunded.provider_subscription_id,
            ownerId: refunded.uid,
            retry: 'server',
          });
        }
      }
    }

    let after: string | null = null;
    for (;;) {
      const page = await deps.subscriptions.listOpen(after, SWEEP_PAGE);
      for (const subscription of page) {
        if (subscription.provider === MANUAL_PROVIDER) continue;
        result.checked++;
        try {
          await sync(subscription);
          await deps.resolveFailure(
            subscription.uid,
            subscription.provider_subscription_id,
            'payment.reconcile',
          );
        } catch (error) {
          result.failed++;
          await deps.reportFailure(error, {
            process: 'payment.reconcile',
            step:
              error instanceof SubscriptionReconcileError
                ? error.reason
                : 'subscription',
            subjectId: subscription.provider_subscription_id,
            ownerId: subscription.uid,
            retry: 'server',
          });
        }
      }
      if (page.length < SWEEP_PAGE) return result;
      after = page[page.length - 1].uid;
    }
  };
}

export type ReconcileSweep = ReturnType<typeof makeReconcileSweep>;
