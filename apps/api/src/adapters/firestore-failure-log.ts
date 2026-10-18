import { randomUUID } from 'node:crypto';
import {
  failureExpiry,
  type FailureLog,
  type FailureRecord,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'process_failures';

/**
 * `FailureLog` backed by Firestore (`process_failures/{id}`).
 *
 * Reads filter by equality only (owner, subject) and sort in memory: a
 * subject's failures are a handful of documents, and an ordered query would
 * need a composite index for no benefit. Expiry is enforced on read as well as
 * by the TTL policy on `expires_at`, which can lag by a day.
 */
export function createFirestoreFailureLog(
  now: () => Date = () => new Date(),
): FailureLog {
  const collection = () => getDb().collection(COLLECTION);

  async function openFor(
    ownerId: string,
    subjectId: string,
  ): Promise<{ id: string; data: FailureRecord }[]> {
    const snap = await collection()
      .where('owner_id', '==', ownerId)
      .where('subject_id', '==', subjectId)
      .get();
    const at = now().getTime();
    return snap.docs
      .map((d) => ({ id: d.id, data: d.data() as FailureRecord }))
      .filter(
        ({ data }) => !data.resolved_at && Date.parse(data.expires_at) > at,
      );
  }

  return {
    async record(failure) {
      const created = now();
      const earlier =
        failure.owner_id && failure.subject_id
          ? (await openFor(failure.owner_id, failure.subject_id)).filter(
              ({ data }) => data.process === failure.process,
            ).length
          : 0;
      const record: FailureRecord = {
        ...failure,
        failure_id: randomUUID(),
        attempt: earlier + 1,
        created_at: created.toISOString(),
        expires_at: failureExpiry(created),
      };
      await collection()
        .doc(record.failure_id)
        .set({
          // Firestore rejects `undefined`; an absent field stays absent.
          ...JSON.parse(JSON.stringify(record)),
          // The TTL policy needs a timestamp, not a string.
          expires_ttl: new Date(record.expires_at),
        });
      return record;
    },

    async latestOpen(ownerId, subjectId, processes) {
      const open = (await openFor(ownerId, subjectId))
        .map(({ data }) => data)
        .filter((r) => processes.includes(r.process))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return open[0] ?? null;
    },

    async resolve(ownerId, subjectId, process) {
      const resolved_at = now().toISOString();
      const open = (await openFor(ownerId, subjectId)).filter(
        ({ data }) => data.process === process,
      );
      await Promise.all(
        open.map(({ id }) => collection().doc(id).update({ resolved_at })),
      );
    },

    async removeAllForOwner(ownerId) {
      return deleteMatching(collection().where('owner_id', '==', ownerId));
    },
  };
}
