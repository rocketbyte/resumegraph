import { FieldValue } from 'firebase-admin/firestore';
import {
  SharedResumeSchema,
  type SharedResume,
  type SharedResumeStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'shared_resumes';

/**
 * `SharedResumeStore` backed by Firestore (`shared_resumes/{link_id}`). Keyed
 * by the link, so the public page reads exactly one document; found by run
 * through the `(owner_id, run_id)` index.
 */
export function createFirestoreSharedResumeStore(): SharedResumeStore {
  const collection = () => getDb().collection(COLLECTION);
  const ofRun = (ownerId: string, runId: string) =>
    collection().where('owner_id', '==', ownerId).where('run_id', '==', runId);

  return {
    async getByLink(linkId) {
      const snap = await collection().doc(linkId).get();
      return snap.exists ? SharedResumeSchema.parse(snap.data()) : null;
    },

    async getByRun(ownerId, runId) {
      const snap = await ofRun(ownerId, runId).limit(1).get();
      const doc = snap.docs[0];
      return doc ? SharedResumeSchema.parse(doc.data()) : null;
    },

    async put(share: SharedResume) {
      await collection()
        .doc(share.link_id)
        // Firestore rejects `undefined`; an absent field stays absent.
        .set(JSON.parse(JSON.stringify(share)));
    },

    async listByOwner(ownerId) {
      const snap = await collection().where('owner_id', '==', ownerId).get();
      return snap.docs.map((d) => SharedResumeSchema.parse(d.data()));
    },

    async countView(linkId, at) {
      try {
        // `update` fails on a missing document, so a revoked link counts nothing.
        await collection()
          .doc(linkId)
          .update({ view_count: FieldValue.increment(1), last_viewed_at: at });
        return true;
      } catch (error) {
        if ((error as { code?: number }).code === 5) return false; // NOT_FOUND
        throw error;
      }
    },

    async removeByRun(ownerId, runId) {
      return deleteMatching(ofRun(ownerId, runId));
    },

    async removeAllForOwner(ownerId) {
      return deleteMatching(collection().where('owner_id', '==', ownerId));
    },
  };
}
