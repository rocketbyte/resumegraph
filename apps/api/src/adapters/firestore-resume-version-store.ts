import {
  ResumeVersionSchema,
  type ResumeVersion,
  type ResumeVersionStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'resume_versions';

/** One document per run and language, so a switch reads exactly one. */
const docId = (runId: string, language: string) => `${runId}__${language}`;

/**
 * `ResumeVersionStore` backed by Firestore (`resume_versions/{run}__{language}`).
 * Owner-scoped on every read, like the run it belongs to.
 */
export function createFirestoreResumeVersionStore(): ResumeVersionStore {
  const collection = () => getDb().collection(COLLECTION);
  const ofRun = (runId: string, ownerId: string) =>
    collection().where('owner_id', '==', ownerId).where('run_id', '==', runId);

  return {
    async get(runId, ownerId, language) {
      const snap = await collection().doc(docId(runId, language)).get();
      if (!snap.exists) return null;
      const version = ResumeVersionSchema.parse(snap.data());
      return version.owner_id === ownerId ? version : null;
    },

    async list(runId, ownerId) {
      // The states only: the menu must not pull every resume to draw a list.
      const snap = await ofRun(runId, ownerId)
        .select('language', 'lineage', 'content_hash')
        .get();
      return snap.docs.map((d) => ({
        language: d.get('language'),
        lineage: d.get('lineage'),
        content_hash: d.get('content_hash'),
      }));
    },

    async listFull(runId, ownerId) {
      const snap = await ofRun(runId, ownerId).get();
      return snap.docs.map((d) => ResumeVersionSchema.parse(d.data()));
    },

    async put(version: ResumeVersion) {
      await collection()
        .doc(docId(version.run_id, version.language))
        // Firestore rejects `undefined`; an absent field stays absent.
        .set(JSON.parse(JSON.stringify(version)));
    },

    async removeByRun(runId, ownerId) {
      return deleteMatching(ofRun(runId, ownerId));
    },

    async removeAllForOwner(ownerId) {
      return deleteMatching(collection().where('owner_id', '==', ownerId));
    },
  };
}
