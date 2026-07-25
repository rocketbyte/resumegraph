import { randomUUID } from 'node:crypto';
import {
  MAX_SOURCE_FILENAME_LENGTH,
  type SourceResume,
  type SourceResumeStore,
  type StoredSourceResume,
} from '@cvgs/core';
import { getDb } from '../firebase.js';

const COLLECTION = 'resume_sources';

/** Stored shape: the entry plus the `owner_id` for scoping. */
interface StoredRecord extends StoredSourceResume {
  owner_id: string;
}

/** The summary the API returns — never the storage key. */
function toSummary(d: StoredRecord): SourceResume {
  return {
    id: d.id,
    filename: d.filename,
    content_type: d.content_type as SourceResume['content_type'],
    created_at: d.created_at,
  };
}

/**
 * `SourceResumeStore` backed by Firestore (`resume_sources/{id}`). Owner-scoped:
 * reads require the `owner_id` and yield nothing for a mismatch. Holds metadata
 * only — the resume bytes stay in the `ResumeFileStore` under `resume_ref`, and
 * the extracted text is not persisted. Filenames are PII; retention/deletion of
 * this collection and the blobs it references is owned by #21.
 */
export function createFirestoreSourceResumeStore(): SourceResumeStore {
  const collection = () => getDb().collection(COLLECTION);

  return {
    async record(input) {
      const record: StoredRecord = {
        id: randomUUID(),
        owner_id: input.owner_id,
        resume_ref: input.resume_ref,
        // Stored as given except for a length cap: it is a label, never a key.
        filename: input.filename?.slice(0, MAX_SOURCE_FILENAME_LENGTH),
        content_type: input.content_type as SourceResume['content_type'],
        created_at: new Date().toISOString(),
      };
      await collection().doc(record.id).set(record);
      return toSummary(record);
    },

    async listByOwner(owner_id, limit) {
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .orderBy('created_at', 'desc')
        .limit(limit)
        .get();
      return snap.docs.map((d) => toSummary(d.data() as StoredRecord));
    },

    async getById(owner_id, id) {
      const snap = await collection().doc(id).get();
      if (!snap.exists) return null;
      const data = snap.data() as StoredRecord;
      if (data.owner_id !== owner_id) return null;
      return { ...toSummary(data), resume_ref: data.resume_ref };
    },
  };
}
