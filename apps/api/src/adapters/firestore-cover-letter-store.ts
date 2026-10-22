import { randomUUID } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import {
  postedTitle,
  type CoverLetterStore,
  type CoverLetterSummary,
  type CoverLetterView,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'cover_letters';

/** Stored shape: the owner-scoped view plus the `owner_id` for scoping. */
interface StoredCoverLetter extends CoverLetterView {
  owner_id: string;
  archived_at?: string;
}

const toSummary = (d: StoredCoverLetter): CoverLetterSummary => ({
  id: d.id,
  run_id: d.run_id,
  created_at: d.created_at,
  target_role: postedTitle(d.target_role),
  ...(d.archived_at && { archived_at: d.archived_at }),
});

/**
 * `CoverLetterStore` backed by Firestore (`cover_letters/{id}`). Owner-scoped:
 * reads require the `owner_id` and yield nothing for a mismatch. The letter body
 * is PII; retention/deletion of this collection is owned by #28.
 */
export function createFirestoreCoverLetterStore(): CoverLetterStore {
  const collection = () => getDb().collection(COLLECTION);
  const toView = (d: StoredCoverLetter): CoverLetterView => ({
    id: d.id,
    run_id: d.run_id,
    created_at: d.created_at,
    ...(d.date && { date: d.date }),
    target_role: postedTitle(d.target_role),
    letter: d.letter,
  });

  return {
    async save(input) {
      /* Firestore refuses `undefined`; an absent run or role is left out. */
      const record: StoredCoverLetter = {
        id: randomUUID(),
        owner_id: input.owner_id,
        ...(input.run_id && { run_id: input.run_id }),
        created_at: new Date().toISOString(),
        ...(input.target_role && { target_role: input.target_role }),
        letter: input.letter,
      };
      await collection().doc(record.id).set(record);
      return toView(record);
    },

    async getById(owner_id, id) {
      const snap = await collection().doc(id).get();
      if (!snap.exists) return null;
      const data = snap.data() as StoredCoverLetter;
      return data.owner_id === owner_id ? toView(data) : null;
    },

    /* The candidate's own wording, in a transaction so a read that decided
       what to send cannot be overwritten by a concurrent one. */
    async update(owner_id, id, edit) {
      const ref = collection().doc(id);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return null;
        const data = snap.data() as StoredCoverLetter;
        if (data.owner_id !== owner_id) return null;
        /* Firestore refuses `undefined`: clearing the date removes the field,
           which is what "the day it was written" is stored as. */
        tx.update(ref, {
          letter: edit.letter,
          date: edit.date ?? FieldValue.delete(),
        });
        return toView({
          ...data,
          letter: edit.letter,
          ...(edit.date && { date: edit.date }),
        });
      });
    },

    async listByOwner(owner_id) {
      /* The summary fields only: a listing never needs the letter body. */
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .select('id', 'run_id', 'created_at', 'target_role', 'archived_at')
        .get();
      return snap.docs
        .map((d) => d.data() as StoredCoverLetter)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toSummary);
    },

    /* In a transaction, so two archives racing keep one first date. */
    async setArchived(owner_id, id, archived, at) {
      const ref = collection().doc(id);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return null;
        const data = snap.data() as StoredCoverLetter;
        if (data.owner_id !== owner_id) return null;
        const archived_at = archived ? (data.archived_at ?? at) : undefined;
        tx.update(ref, { archived_at: archived_at ?? FieldValue.delete() });
        return toSummary({ ...data, archived_at });
      });
    },

    async remove(owner_id, id) {
      const ref = collection().doc(id);
      const snap = await ref.get();
      if (
        !snap.exists ||
        (snap.data() as StoredCoverLetter).owner_id !== owner_id
      ) {
        return false;
      }
      await ref.delete();
      return true;
    },

    async removeByRun(owner_id, run_id) {
      /* Both predicates in the query, so a letter belonging to another owner is
         never read, let alone deleted. Equality on two fields needs no
         composite index. */
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .where('run_id', '==', run_id)
        .get();
      await Promise.all(snap.docs.map((d) => d.ref.delete()));
      return snap.docs.map((d) => d.id);
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(collection().where('owner_id', '==', owner_id));
    },
  };
}
