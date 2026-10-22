import type { Subscription, SubscriptionStore } from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'subscriptions';

/**
 * `SubscriptionStore` backed by Firestore (`subscriptions/{uid}`). One document
 * per account, written whole — the record afterwards is exactly what was passed.
 *
 * Server-written only: security rules allow the owner to read and no client to
 * write, because entitlement is decided by a verified provider event and never by
 * the browser.
 */
export function createFirestoreSubscriptionStore(): SubscriptionStore {
  const collection = () => getDb().collection(COLLECTION);
  return {
    async get(uid): Promise<Subscription | null> {
      const snap = await collection().doc(uid).get();
      return snap.exists ? (snap.data() as Subscription) : null;
    },
    async upsert(subscription): Promise<Subscription> {
      await collection().doc(subscription.uid).set(subscription);
      return subscription;
    },
  };
}
