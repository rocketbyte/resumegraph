import {
  DELETION_RECEIPT_RETENTION_YEARS,
  DeletionRecordSchema,
  legalHoldExpiry,
  type DeletionLedger,
  type DeletionRecord,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'account_deletions';

/**
 * How long the request that began a deletion has before the sweep may take it
 * over. Long enough that the two do not work on the same deletion at once in
 * the ordinary case; every step is idempotent, so the rare overlap is harmless.
 */
const LEASE_MS = 15 * 60 * 1000;

/**
 * `DeletionLedger` backed by Firestore (`account_deletions/{uid}`). A completed
 * record is the receipt, and carries `expires_ttl` for the TTL policy that
 * deletes it after {@link DELETION_RECEIPT_RETENTION_YEARS} years.
 */
export function createFirestoreDeletionLedger(): DeletionLedger {
  const collection = () => getDb().collection(COLLECTION);

  function stored(record: DeletionRecord) {
    // Firestore rejects `undefined`; an absent field stays absent.
    const plain = JSON.parse(JSON.stringify(record)) as DeletionRecord;
    return record.status === 'completed' && record.completed_at
      ? {
          ...plain,
          expires_ttl: legalHoldExpiry(
            new Date(record.completed_at),
            DELETION_RECEIPT_RETENTION_YEARS,
          ),
        }
      : plain;
  }

  return {
    async get(uid) {
      const snap = await collection().doc(uid).get();
      return snap.exists ? DeletionRecordSchema.parse(snap.data()) : null;
    },

    async begin(uid, now) {
      const ref = collection().doc(uid);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists) return DeletionRecordSchema.parse(snap.data());
        const record: DeletionRecord = {
          uid,
          status: 'pending',
          requested_at: now.toISOString(),
          due_at: new Date(now.getTime() + LEASE_MS).toISOString(),
          attempts: 0,
          erased: {},
        };
        tx.set(ref, stored(record));
        return record;
      });
    },

    async save(record) {
      await collection().doc(record.uid).set(stored(record));
    },

    async due(now, limit) {
      const snap = await collection()
        .where('due_at', '<=', now.toISOString())
        .orderBy('due_at')
        .limit(limit)
        .get();
      return snap.docs.map((d) => DeletionRecordSchema.parse(d.data()));
    },
  };
}
