import type {
  CalendarSuggestion,
  CalendarSuggestionStore,
} from '@resumegraph/core';
import type { DocumentSnapshot } from 'firebase-admin/firestore';
import { getDb } from '../firebase.js';
import { stored } from './firestore-application-store.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'calendar_suggestions';

/** Writes per batch, under Firestore's 500. */
const PAGE = 400;

/**
 * `CalendarSuggestionStore` backed by Firestore (`calendar_suggestions/{id}`),
 * indexed on `owner_id + starts_at`. The TTL policy on `expires_ttl` deletes one
 * nobody decided on; it has no latency promise, so an expired one is also
 * refused on read.
 */
export function createFirestoreCalendarSuggestionStore(
  now: () => Date = () => new Date(),
): CalendarSuggestionStore {
  const collection = () => getDb().collection(COLLECTION);

  const read = (snap: DocumentSnapshot): CalendarSuggestion | null => {
    const data = snap.data();
    if (!data) return null;
    const { expires_ttl: _ttl, ...suggestion } = data;
    const found = suggestion as CalendarSuggestion;
    return Date.parse(found.expires_at) > now().getTime() ? found : null;
  };
  const live = (docs: DocumentSnapshot[], owner_id: string) =>
    docs.flatMap((d) => {
      const found = read(d);
      return found && found.owner_id === owner_id ? [found] : [];
    });
  const fetchMany = async (owner_id: string, ids: string[]) => {
    const found: CalendarSuggestion[] = [];
    for (let i = 0; i < ids.length; i += PAGE) {
      const refs = ids.slice(i, i + PAGE).map((id) => collection().doc(id));
      found.push(...live(await getDb().getAll(...refs), owner_id));
    }
    return found;
  };

  return {
    async get(owner_id, id) {
      return live([await collection().doc(id).get()], owner_id)[0] ?? null;
    },

    getMany: fetchMany,

    async put(suggestions) {
      for (let i = 0; i < suggestions.length; i += PAGE) {
        const batch = getDb().batch();
        for (const s of suggestions.slice(i, i + PAGE)) {
          batch.set(collection().doc(s.id), {
            ...stored(s),
            // Firestore TTL deletes only on a Timestamp.
            expires_ttl: new Date(s.expires_at),
          });
        }
        await batch.commit();
      }
    },

    async remove(owner_id, ids) {
      /* Only the owner's: an id is not proof of whose it is. */
      const mine = await fetchMany(owner_id, ids);
      for (let i = 0; i < mine.length; i += PAGE) {
        const batch = getDb().batch();
        for (const s of mine.slice(i, i + PAGE)) {
          batch.delete(collection().doc(s.id));
        }
        await batch.commit();
      }
    },

    async listInWindow(owner_id, from, to) {
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .where('starts_at', '>=', from)
        .where('starts_at', '<', to)
        .orderBy('starts_at')
        .get();
      return live(snap.docs, owner_id);
    },

    async listAllForOwner(owner_id) {
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .orderBy('starts_at')
        .get();
      return live(snap.docs, owner_id);
    },

    async countFrom(owner_id, from) {
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .where('starts_at', '>=', from)
        .count()
        .get();
      return snap.data().count;
    },

    async removeSeries(owner_id, series_id) {
      return deleteMatching(
        collection()
          .where('owner_id', '==', owner_id)
          .where('series_id', '==', series_id),
      );
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(collection().where('owner_id', '==', owner_id));
    },
  };
}
