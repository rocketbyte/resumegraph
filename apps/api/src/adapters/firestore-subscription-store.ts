import { FieldPath } from 'firebase-admin/firestore';
import type { Subscription, SubscriptionStore } from '@resumegraph/core';
import { getDb } from '../firebase.js';

/** Every status a provider may still bill or change. */
const OPEN = ['active', 'past_due', 'cancelled', 'suspended'];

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
    async listBillingToStop(limit): Promise<Subscription[]> {
      // Any `refunded_at` sorts after the empty string; stopped ones are few.
      const snap = await collection()
        .where('refunded_at', '>', '')
        .limit(limit)
        .get();
      return snap.docs
        .map((doc) => doc.data() as Subscription)
        .filter((s) => !s.billing_stopped_at);
    },
    async listOpen(after, limit): Promise<Subscription[]> {
      let query = collection()
        .where('status', 'in', OPEN)
        .orderBy(FieldPath.documentId())
        .limit(limit);
      if (after) query = query.startAfter(after);
      const snap = await query.get();
      return snap.docs.map((doc) => doc.data() as Subscription);
    },
  };
}
