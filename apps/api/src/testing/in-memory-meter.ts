import {
  currentPeriod,
  rollUsage,
  type Subscription,
  type Usage,
} from '@resumegraph/core';
import type { UsageCounters } from '../metering/counters.js';
import { createMeter, makeUsageView } from '../metering/policy.js';
import { createInMemorySubscriptionStore } from '../dev/memory.js';

/** In-memory `UsageCounters` for offline tests (single-threaded → atomic). */
export function createInMemoryUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const store = new Map<string, Usage>();
  const normalize = (uid: string): Usage =>
    rollUsage(uid, store.get(uid), currentPeriod(now()));
  return {
    async withUsage(uid, mutate) {
      const { next, value } = mutate(normalize(uid));
      store.set(uid, next);
      return value;
    },
    async read(uid) {
      return normalize(uid);
    },
    async remove(uid) {
      return store.delete(uid);
    },
  };
}

/**
 * A full in-memory metering stack (counters + subscriptions + capped meter +
 * usage view). `subscriptions` is exposed so a test can put an account on a paid
 * plan the way production does — by writing the subscription record the meter
 * reads — rather than by poking the usage counter's plan field, which the meter
 * now overwrites on every reserve.
 */
export function createTestMetering(
  options: {
    now?: () => Date;
    subscription?: Subscription;
  } = {},
) {
  const counters = createInMemoryUsageCounters(options.now);
  const subscriptions = createInMemorySubscriptionStore();
  if (options.subscription) void subscriptions.upsert(options.subscription);
  return {
    counters,
    subscriptions,
    // One clock for counters, meter and view, so a test can move a month.
    meter: createMeter(counters, subscriptions, options.now),
    usageView: makeUsageView(counters, subscriptions, undefined, options.now),
  };
}
