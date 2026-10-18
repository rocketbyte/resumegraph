import { FieldPath, type Query } from 'firebase-admin/firestore';
import {
  type ActivityRecord,
  type ApplicationRecord,
  type ApplicationStore,
  type Page,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';
import { decodeSortCursor, encodeSortCursor } from './application-page.js';

const COLLECTION = 'applications';
const ACTIVITY = 'application_activity';

/**
 * Firestore refuses `undefined` anywhere in a document. The domain rules never
 * produce one on purpose, but an optional field spread from a partial object
 * can; dropping it here is what "absent" means in this store anyway.
 */
export function stored<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stored) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, stored(v)]),
    ) as T;
  }
  return value;
}

/**
 * Read `limit + 1` from a query ordered by `field` then id, newest first, and
 * page it — the one extra document says whether there is a next page.
 */
async function pageOf<T>(
  query: Query,
  field: string,
  limit: number,
  cursor: string | undefined,
  sortOf: (item: T) => string,
  idOf: (item: T) => string,
): Promise<Page<T>> {
  let ordered = query
    .orderBy(field, 'desc')
    .orderBy(FieldPath.documentId(), 'desc');
  const after = cursor ? decodeSortCursor(cursor) : null;
  if (after) ordered = ordered.startAfter(after.sort, after.id);
  const snap = await ordered.limit(limit + 1).get();
  const items = snap.docs.slice(0, limit).map((d) => d.data() as T);
  const last = items.at(-1);
  return snap.size > limit && last
    ? {
        items,
        next_cursor: encodeSortCursor({ sort: sortOf(last), id: idOf(last) }),
      }
    : { items };
}

/**
 * `ApplicationStore` backed by Firestore (`applications/{id}` and
 * `application_activity/{id}`, both carrying `owner_id`). Every read checks the
 * owner; every mutation writes the record and its activity in one transaction.
 */
export function createFirestoreApplicationStore(): ApplicationStore {
  const applications = () => getDb().collection(COLLECTION);
  const activity = () => getDb().collection(ACTIVITY);
  const owned = (record: ApplicationRecord | undefined, owner_id: string) =>
    record && record.owner_id === owner_id ? record : null;

  return {
    async create(record, entries) {
      const batch = getDb().batch();
      batch.create(applications().doc(record.id), stored(record));
      for (const entry of entries) {
        batch.set(activity().doc(entry.id), stored(entry));
      }
      await batch.commit();
    },

    async get(owner_id, id) {
      const snap = await applications().doc(id).get();
      return owned(snap.data() as ApplicationRecord | undefined, owner_id);
    },

    async list(owner_id, { archived, limit, cursor }) {
      return pageOf<ApplicationRecord>(
        applications()
          .where('owner_id', '==', owner_id)
          .where('archived', '==', archived),
        'updated_at',
        limit,
        cursor,
        (a) => a.updated_at,
        (a) => a.id,
      );
    },

    async mutate(owner_id, id, fn) {
      const ref = applications().doc(id);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const current = owned(
          snap.data() as ApplicationRecord | undefined,
          owner_id,
        );
        if (!current) return null;
        const decision = fn(current);
        if (decision === 'unchanged') return current;
        /* `set` without merge: the record is the whole document, so a field
           the rule removed (a cleared `closed_at`) is removed here too. */
        tx.set(ref, stored(decision.next));
        for (const entry of decision.put ?? []) {
          tx.set(activity().doc(entry.id), stored(entry));
        }
        for (const entryId of decision.remove ?? []) {
          tx.delete(activity().doc(entryId));
        }
        return decision.next;
      });
    },

    async countActive(owner_id) {
      const snap = await applications()
        .where('owner_id', '==', owner_id)
        .where('archived', '==', false)
        .count()
        .get();
      return snap.data().count;
    },

    async getActivity(owner_id, application_id, entry_id) {
      const snap = await activity().doc(entry_id).get();
      const entry = snap.data() as ActivityRecord | undefined;
      return entry &&
        entry.owner_id === owner_id &&
        entry.application_id === application_id
        ? entry
        : null;
    },

    async listActivity(owner_id, application_id, { limit, cursor }) {
      return pageOf<ActivityRecord>(
        activity()
          .where('owner_id', '==', owner_id)
          .where('application_id', '==', application_id),
        'at',
        limit,
        cursor,
        (e) => e.at,
        (e) => e.id,
      );
    },

    async remove(owner_id, id) {
      const ref = applications().doc(id);
      const snap = await ref.get();
      if (!owned(snap.data() as ApplicationRecord | undefined, owner_id)) {
        return false;
      }
      /* The log first: a crash between the two leaves orphaned entries that
         still carry `owner_id`, so the account eraser finds them. */
      await deleteMatching(
        activity()
          .where('owner_id', '==', owner_id)
          .where('application_id', '==', id),
      );
      await ref.delete();
      return true;
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(applications().where('owner_id', '==', owner_id));
    },

    async removeAllActivityForOwner(owner_id) {
      return deleteMatching(activity().where('owner_id', '==', owner_id));
    },
  };
}
