import {
  currentPeriod,
  DEFAULT_PLAN,
  type Subscription,
  type Usage,
} from '@cvgs/core';
import type { UsageCounters } from '../metering/counters.js';
import { createMeter, makeUsageView } from '../metering/policy.js';
import { createInMemorySubscriptionStore } from '../dev/memory.js';

/** In-memory `UsageCounters` for offline tests (single-threaded → atomic). */
export function createInMemoryUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const store = new Map<string, Usage>();
  const normalize = (uid: string): Usage => {
    const period = currentPeriod(now());
    const existing = store.get(uid);
    // Credits survive the month roll; the run count does not.
    const credit_balance = existing?.credit_balance ?? 0;
    return existing && existing.period === period
      ? { ...existing, credit_balance }
      : {
          uid,
          plan: existing?.plan ?? DEFAULT_PLAN,
          period,
          count: 0,
          source_additions: 0,
          translations: 0,
          credit_balance,
        };
  };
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
    meter: createMeter(counters, subscriptions),
    usageView: makeUsageView(counters, subscriptions),
  };
}
