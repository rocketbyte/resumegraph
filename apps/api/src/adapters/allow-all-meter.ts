import { randomUUID } from 'node:crypto';
import type { Reservation, UsageMeter } from '@cvgs/core';

/**
 * Dev `UsageMeter` that always allows. It keeps the metering call site wired so
 * `usage-metering-billing` (#8) can drop in the real Stripe/Firestore meter
 * without changing the routes. NOT for production behind a public endpoint (the
 * metering gate).
 */
export function createAllowAllMeter(): UsageMeter {
  return {
    async reserve(owner_id: string): Promise<Reservation> {
      return { id: randomUUID(), owner_id };
    },
    async commit(): Promise<void> {
      /* no-op */
    },
    async release(): Promise<void> {
      /* no-op */
    },
  };
}
