import { currentPeriod, type BillingPort, type Usage } from '@cvgs/core';
import type { UsageCounters } from '../metering/counters.js';
import { createMeter, makeUsageView } from '../metering/policy.js';
import { noopBilling } from '../adapters/stripe-billing.js';

/** In-memory `UsageCounters` for offline tests (single-threaded → atomic). */
export function createInMemoryUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const store = new Map<string, Usage>();
  const normalize = (uid: string): Usage => {
    const period = currentPeriod(now());
    const existing = store.get(uid);
    return existing && existing.period === period
      ? existing
      : { uid, plan: existing?.plan ?? 'free', period, count: 0 };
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
  };
}

/** A full in-memory metering stack (counters + capped meter + usage view). */
export function createTestMetering(options: {
  now?: () => Date;
  billing?: BillingPort;
} = {}) {
  const counters = createInMemoryUsageCounters(options.now);
  return {
    counters,
    meter: createMeter(counters, options.billing ?? noopBilling),
    usageView: makeUsageView(counters),
  };
}
