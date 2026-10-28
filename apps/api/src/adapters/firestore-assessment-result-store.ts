import {
  AssessmentResultSchema,
  topicHash,
  type AssessmentResult,
  type AssessmentResultStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'assessment_results';

/**
 * `AssessmentResultStore` backed by Firestore
 * (`assessment_results/{owner_id}__{topic hash}`): one document per account and
 * topic, so a grade reads and writes exactly one. Equality filters only, which
 * Firestore serves from its single-field indexes.
 */
export function createFirestoreAssessmentResultStore(): AssessmentResultStore {
  const collection = () => getDb().collection(COLLECTION);
  const ref = (ownerId: string, topicKey: string) =>
    collection().doc(`${ownerId}__${topicHash(topicKey)}`);
  const parse = (data: unknown) => AssessmentResultSchema.parse(data);
  const owned = (ownerId: string) =>
    collection().where('owner_id', '==', ownerId);

  return {
    async get(ownerId, topicKey) {
      const snap = await ref(ownerId, topicKey).get();
      return snap.exists ? parse(snap.data()) : null;
    },

    async listByOwner(ownerId) {
      const snap = await owned(ownerId).get();
      return snap.docs.map((d) => parse(d.data()));
    },

    async listPublic(ownerId) {
      const snap = await owned(ownerId).where('public', '==', true).get();
      return snap.docs.map((d) => parse(d.data()));
    },

    async update(ownerId, topicKey, next) {
      const doc = ref(ownerId, topicKey);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(doc);
        const current = snap.exists ? parse(snap.data()) : null;
        const updated = AssessmentResultSchema.parse(next(current));
        if (updated !== current) tx.set(doc, updated);
        return updated;
      });
    },

    async setPublic(ownerId, topicKey, isPublic) {
      const doc = ref(ownerId, topicKey);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(doc);
        if (!snap.exists) return null;
        const updated: AssessmentResult = {
          ...parse(snap.data()),
          public: isPublic,
        };
        tx.set(doc, updated);
        return updated;
      });
    },

    async remove(ownerId, topicKey) {
      const doc = ref(ownerId, topicKey);
      const snap = await doc.get();
      if (!snap.exists) return false;
      await doc.delete();
      return true;
    },

    async removeAllForOwner(ownerId) {
      return deleteMatching(owned(ownerId));
    },
  };
}
