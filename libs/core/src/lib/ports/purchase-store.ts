import type { Purchase, PurchaseView } from '../purchase.js';

/**
 * Persistence for purchases. Owner-scoped: a list yields only the caller's own,
 * and as `PurchaseView` — the provider reference stays server-side.
 */
export interface PurchaseStore {
  record(purchase: Purchase): Promise<Purchase>;
  /** Owner-scoped, newest first. */
  listByOwner(owner_id: string): Promise<PurchaseView[]>;
  /** Marks a purchase refunded by its provider reference; no-op when unknown. */
  markRefunded(provider_reference: string): Promise<void>;
}
