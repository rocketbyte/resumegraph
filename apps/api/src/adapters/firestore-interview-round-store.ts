import type { InterviewRound, InterviewRoundStore } from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { stored } from './firestore-application-store.js';
import { calendarJobRef } from './firestore-calendar-connection-store.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'interview_rounds';

const soonest = (a: InterviewRound, b: InterviewRound) =>
  a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id);

/**
 * `InterviewRoundStore` backed by Firestore (`interview_rounds/{id}`, carrying
 * `owner_id` and `application_id`). Indexed on `owner_id + starts_at` for the
 * schedule; an application's rounds are capped at fifty, so they are read whole.
 *
 * A change that must reach Google is written with its job in one transaction (#177).
 */
export function createFirestoreInterviewRoundStore(): InterviewRoundStore {
  const rounds = () => getDb().collection(COLLECTION);
  const owned = (round: InterviewRound | undefined, owner_id: string) =>
    round && round.owner_id === owner_id ? round : null;

  return {
    async create(round, job) {
      const batch = getDb().batch();
      batch.create(rounds().doc(round.id), stored(round));
      if (job) batch.set(calendarJobRef(job.id), stored(job));
      await batch.commit();
    },

    async get(owner_id, id) {
      const snap = await rounds().doc(id).get();
      return owned(snap.data() as InterviewRound | undefined, owner_id);
    },

    async listForApplication(owner_id, application_id) {
      const snap = await rounds()
        .where('owner_id', '==', owner_id)
        .where('application_id', '==', application_id)
        .get();
      return snap.docs.map((d) => d.data() as InterviewRound).sort(soonest);
    },

    async listInWindow(owner_id, from, to) {
      const snap = await rounds()
        .where('owner_id', '==', owner_id)
        .where('starts_at', '>=', from)
        .where('starts_at', '<', to)
        .orderBy('starts_at')
        .get();
      return snap.docs.map((d) => d.data() as InterviewRound);
    },

    async listByGoogleEvents(owner_id, event_ids) {
      const found: InterviewRound[] = [];
      /* Firestore takes at most 30 values in one `in`. */
      for (let i = 0; i < event_ids.length; i += 30) {
        const snap = await rounds()
          .where('owner_id', '==', owner_id)
          .where('google.event_id', 'in', event_ids.slice(i, i + 30))
          .get();
        found.push(...snap.docs.map((d) => d.data() as InterviewRound));
      }
      return found;
    },

    async listAllForOwner(owner_id) {
      const snap = await rounds().where('owner_id', '==', owner_id).get();
      return snap.docs.map((d) => d.data() as InterviewRound).sort(soonest);
    },

    async update(owner_id, id, fn, jobOf) {
      const ref = rounds().doc(id);
      return getDb().runTransaction(async (tx) => {
        const current = owned(
          (await tx.get(ref)).data() as InterviewRound | undefined,
          owner_id,
        );
        if (!current) return null;
        const next = fn(current);
        if (next === 'unchanged') return current;
        tx.set(ref, stored(next));
        const job = jobOf?.(current, next);
        if (job) tx.set(calendarJobRef(job.id), stored(job));
        return next;
      });
    },

    async remove(owner_id, id, jobOf) {
      const ref = rounds().doc(id);
      return getDb().runTransaction(async (tx) => {
        const current = owned(
          (await tx.get(ref)).data() as InterviewRound | undefined,
          owner_id,
        );
        if (!current) return false;
        tx.delete(ref);
        const job = jobOf?.(current);
        if (job) tx.set(calendarJobRef(job.id), stored(job));
        return true;
      });
    },

    async removeForApplication(owner_id, application_id, jobOf) {
      /* At most fifty rounds, so they go with their jobs in one transaction. */
      const query = rounds()
        .where('owner_id', '==', owner_id)
        .where('application_id', '==', application_id);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(query);
        for (const doc of snap.docs) {
          tx.delete(doc.ref);
          const job = jobOf?.(doc.data() as InterviewRound);
          if (job) tx.set(calendarJobRef(job.id), stored(job));
        }
        return snap.size;
      });
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(rounds().where('owner_id', '==', owner_id));
    },
  };
}
