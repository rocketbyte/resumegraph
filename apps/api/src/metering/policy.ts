import { randomUUID } from 'node:crypto';
import {
  planLimit,
  type BillingPort,
  type Reservation,
  type UsageMeter,
  type UsageView,
} from '@cvgs/core';
import type { UsageCounters } from './counters.js';

/**
 * The metering policy — reserve/commit/release — written once over the
 * `UsageCounters` transaction abstraction, so the exact enforcement path is the
 * same for Firestore (prod) and the in-memory store (tests).
 *
 * - `reserve`: atomically refuse at/over the plan cap, else increment.
 * - `commit`:  best-effort billing report; never fails the run.
 * - `release`: atomically refund (never below zero).
 */
export function createMeter(
  counters: UsageCounters,
  billing: BillingPort,
): UsageMeter {
  return {
    async reserve(uid: string): Promise<Reservation | null> {
      return counters.withUsage<Reservation | null>(uid, (current) => {
        if (current.count >= planLimit(current.plan)) {
          return { next: current, value: null };
        }
        return {
          next: { ...current, count: current.count + 1 },
          value: { id: randomUUID(), owner_id: uid },
        };
      });
    },

    async commit(reservation: Reservation): Promise<void> {
      try {
        await billing.reportUsage(reservation.owner_id, 1);
      } catch {
        /* billing is best-effort; a report failure never fails the run */
      }
    },

    async release(reservation: Reservation): Promise<void> {
      await counters.withUsage(reservation.owner_id, (current) => ({
        next: { ...current, count: Math.max(0, current.count - 1) },
        value: undefined,
      }));
    },
  };
}

/** Owner-facing plan + remaining-quota view from the counters. */
export function makeUsageView(counters: UsageCounters) {
  return async (uid: string): Promise<UsageView> => {
    const usage = await counters.read(uid);
    const limit = planLimit(usage.plan);
    return {
      plan: usage.plan,
      limit,
      used: usage.count,
      remaining: Math.max(0, limit - usage.count),
      period: usage.period,
    };
  };
}
