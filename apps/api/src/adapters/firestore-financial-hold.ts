import type { FinancialRecordHold, LegalHoldStore } from '@resumegraph/core';
import { getDb } from '../firebase.js';

/**
 * Stamps the financial records a deleted account leaves behind with the time
 * the TTL policy may delete them. Stamped at deletion, not at write: a live
 * account's records are needed for as long as the account exists, and a plan
 * granted by hand is never rewritten, so a write-time expiry would one day
 * take it away.
 */
export function createFirestoreFinancialHold(): FinancialRecordHold {
  return {
    async hold(uid, until) {
      const db = getDb();
      const subscription = db.collection('subscriptions').doc(uid);
      const [sub, purchases, events, commissions] = await Promise.all([
        subscription.get(),
        db.collection('purchases').where('owner_id', '==', uid).get(),
        db.collection('payment_events').where('owner_id', '==', uid).get(),
        // What a referrer earned is theirs, and a financial record (#160).
        db.collection('commissions').where('referrer_id', '==', uid).get(),
      ]);
      const refs = [
        ...(sub.exists ? [subscription] : []),
        ...purchases.docs.map((d) => d.ref),
        ...events.docs.map((d) => d.ref),
        ...commissions.docs.map((d) => d.ref),
      ];
      /* Firestore allows 500 writes per batch. */
      for (let i = 0; i < refs.length; i += 400) {
        const batch = db.batch();
        for (const ref of refs.slice(i, i + 400)) {
          batch.update(ref, { expires_ttl: until });
        }
        await batch.commit();
      }
      const counts: Record<LegalHoldStore, number> = {
        subscriptions: sub.exists ? 1 : 0,
        purchases: purchases.size,
        payment_events: events.size,
        commissions: commissions.size,
      };
      return counts;
    },
  };
}
