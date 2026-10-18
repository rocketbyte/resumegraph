import type { Purchase, PurchaseStore, PurchaseView } from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'purchases';

/**
 * `PurchaseStore` backed by Firestore (`purchases/{id}`). Owner-scoped: a list
 * yields only the caller's own rows, projected to `PurchaseView` so the provider
 * reference never leaves the API.
 *
 * The stored record holds no payment instrument, payer name, or payer contact
 * detail — the provider holds those, and the buyer approves on the provider's own
 * domain.
 */
export function createFirestorePurchaseStore(): PurchaseStore {
  const collection = () => getDb().collection(COLLECTION);
  const toView = (d: Purchase): PurchaseView => ({
    id: d.id,
    item: d.item,
    amount_cents: d.amount_cents,
    currency: d.currency,
    status: d.status,
    created_at: d.created_at,
  });

  return {
    async record(purchase) {
      await collection().doc(purchase.id).set(purchase);
      return purchase;
    },

    async listByOwner(owner_id) {
      const snap = await collection().where('owner_id', '==', owner_id).get();
      return snap.docs
        .map((d) => d.data() as Purchase)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toView);
    },

    async markRefunded(provider_reference) {
      const snap = await collection()
        .where('provider_reference', '==', provider_reference)
        .get();
      // A refund for something never recorded is not an error — the provider can
      // refund a payment whose capture notification we dropped.
      await Promise.all(
        snap.docs.map((d) => d.ref.update({ status: 'refunded' })),
      );
    },
  };
}
