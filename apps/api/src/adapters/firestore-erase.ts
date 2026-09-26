import type { Query } from 'firebase-admin/firestore';
import { getDb } from '../firebase.js';

/** Firestore allows 500 writes per batch; stay under it. */
const PAGE = 400;

/**
 * Delete every document a query matches, a page at a time, and yield how many.
 * Re-queries after each page rather than paging with a cursor: what was deleted
 * no longer matches, so the next page is simply the next matches.
 */
export async function deleteMatching(query: Query): Promise<number> {
  let total = 0;
  for (;;) {
    const snap = await query.limit(PAGE).get();
    if (snap.empty) return total;
    const batch = getDb().batch();
    for (const doc of snap.docs) batch.delete(doc.ref);
    await batch.commit();
    total += snap.size;
    if (snap.size < PAGE) return total;
  }
}
