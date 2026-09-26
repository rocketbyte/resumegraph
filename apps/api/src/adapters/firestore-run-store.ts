import { randomUUID } from 'node:crypto';
import {
  toRunSummary,
  type CreateRunInput,
  type RunRecord,
  type RunStore,
} from '@cvgs/core';
import { FieldValue } from 'firebase-admin/firestore';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'runs';

/**
 * A patch, with every key the caller set to `undefined` turned into a field
 * DELETE.
 *
 * `merge: true` is the right default — a patch names what it changes and leaves
 * the rest alone — but it leaves no way to say "this field should stop
 * existing", and Firestore refuses `undefined` as a value outright rather than
 * reading it as absence (the same rule `create` above spreads around).
 *
 * A key that is PRESENT and undefined is the caller asking for removal;
 * a key that is absent is the caller not mentioning the field. `Partial<T>`
 * cannot tell those apart in the type system, but `in` tells them apart at
 * runtime, which is where the distinction is needed. Clearing a document's name
 * is the first caller to want it: storing `''` instead would leave a name that
 * is present and blank, and every surface would then have to decide for itself
 * whether that counted as named.
 */
function withDeletes(patch: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [
      k,
      v === undefined ? FieldValue.delete() : v,
    ]),
  );
}

/**
 * `RunStore` backed by Firestore (`runs/{run_id}`). Owner-scoped: `get`/`update`
 * require the `owner_id` and yield nothing for a mismatch — defense in depth atop
 * the security rules. The full server-side state (including resume PII) lives in
 * the doc, so it never round-trips through the client.
 */
export function createFirestoreRunStore(): RunStore {
  const collection = () => getDb().collection(COLLECTION);

  return {
    async create(input: CreateRunInput): Promise<RunRecord> {
      const now = new Date().toISOString();
      const record: RunRecord = {
        run_id: randomUUID(),
        owner_id: input.owner_id,
        resume_text: input.resume_text,
        /* Spread, never `job_text: undefined`: a document started from
         scratch has no posting, and Firestore refuses `undefined` as a
         value rather than treating it as absent. */
        ...(input.job_text === undefined ? {} : { job_text: input.job_text }),
        status: 'analyzing',
        created_at: now,
        updated_at: now,
      };
      await collection().doc(record.run_id).set(record);
      return record;
    },

    async get(run_id, owner_id): Promise<RunRecord | null> {
      const snap = await collection().doc(run_id).get();
      if (!snap.exists) return null;
      const data = snap.data() as RunRecord;
      return data.owner_id === owner_id ? data : null;
    },

    async update(run_id, owner_id, patch): Promise<RunRecord> {
      const ref = collection().doc(run_id);
      const snap = await ref.get();
      if (!snap.exists || (snap.data() as RunRecord).owner_id !== owner_id) {
        throw new Error(`run ${run_id} not found for owner`);
      }
      await ref.set(
        { ...withDeletes(patch), updated_at: new Date().toISOString() },
        { merge: true },
      );
      const after = await ref.get();
      return after.data() as RunRecord;
    },

    async listByOwner(owner_id) {
      // Filter by owner in the query; sort in memory to avoid a composite index.
      const snap = await collection().where('owner_id', '==', owner_id).get();
      return snap.docs
        .map((d) => d.data() as RunRecord)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toRunSummary);
    },

    async remove(run_id, owner_id) {
      /*
       * Read before deleting, so a run belonging to somebody else is a no-op
       * rather than a deletion. Every other read here is owner-scoped the same
       * way; a `delete` by id alone would be the one operation in this store
       * that took the caller's word for whose document it was.
       */
      const ref = collection().doc(run_id);
      const snap = await ref.get();
      const record = snap.data() as RunRecord | undefined;
      if (!record || record.owner_id !== owner_id) return;
      await ref.delete();
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(collection().where('owner_id', '==', owner_id));
    },
  };
}
