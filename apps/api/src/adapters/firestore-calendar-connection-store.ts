import type {
  CalendarConnection,
  CalendarConnectionStore,
  CalendarSyncJob,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { stored } from './firestore-application-store.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'calendar_connections';
const JOBS = 'calendar_sync_jobs';

/** Where a change waiting for Google is kept; written with its round. */
export const calendarJobRef = (id: string) => getDb().collection(JOBS).doc(id);

/**
 * `CalendarConnectionStore` backed by Firestore (`calendar_connections/{uid}`
 * and `calendar_sync_jobs/{id}`). The credential arrives sealed; this never
 * sees a token. Both sweeps read one single-field index.
 */
export function createFirestoreCalendarConnectionStore(): CalendarConnectionStore {
  const connections = () => getDb().collection(COLLECTION);
  const jobs = () => getDb().collection(JOBS);

  return {
    async get(owner_id) {
      const snap = await connections().doc(owner_id).get();
      return (snap.data() as CalendarConnection | undefined) ?? null;
    },

    async update(owner_id, fn) {
      const ref = connections().doc(owner_id);
      return getDb().runTransaction(async (tx) => {
        const current =
          ((await tx.get(ref)).data() as CalendarConnection | undefined) ??
          null;
        const next = fn(current);
        if (!next) return current;
        /* `set` without merge: a field the rule dropped is dropped here. */
        tx.set(ref, stored(next));
        return next;
      });
    },

    async findByChannel(channel_id) {
      const snap = await connections()
        .where('channel.id', '==', channel_id)
        .limit(1)
        .get();
      return (snap.docs[0]?.data() as CalendarConnection | undefined) ?? null;
    },

    async due(now, limit) {
      const snap = await connections()
        .where('next_sync_at', '<=', now.toISOString())
        .orderBy('next_sync_at')
        .limit(limit)
        .get();
      return snap.docs.map((d) => d.id);
    },

    async remove(owner_id) {
      const ref = connections().doc(owner_id);
      if (!(await ref.get()).exists) return false;
      await ref.delete();
      return true;
    },

    async putJobs(list) {
      for (let i = 0; i < list.length; i += 400) {
        const batch = getDb().batch();
        for (const job of list.slice(i, i + 400)) {
          batch.set(jobs().doc(job.id), stored(job));
        }
        await batch.commit();
      }
    },

    async dueJobs(now, limit) {
      const snap = await jobs()
        .where('next_attempt_at', '<=', now.toISOString())
        .orderBy('next_attempt_at')
        .limit(limit)
        .get();
      return snap.docs.map((d) => d.data() as CalendarSyncJob);
    },

    async listJobs(owner_id) {
      const snap = await jobs().where('owner_id', '==', owner_id).get();
      return snap.docs.map((d) => d.data() as CalendarSyncJob);
    },

    async settleJob(job, next) {
      const ref = jobs().doc(job.id);
      await getDb().runTransaction(async (tx) => {
        const current = (await tx.get(ref)).data() as
          CalendarSyncJob | undefined;
        if (current?.revision !== job.revision) return;
        if (next) tx.set(ref, stored(next));
        else tx.delete(ref);
      });
    },

    async removeJobs(owner_id) {
      return deleteMatching(jobs().where('owner_id', '==', owner_id));
    },
  };
}
