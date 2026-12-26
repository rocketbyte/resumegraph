import {
  firstWritingDue,
  letterIncluded,
  listedSummary,
  type CreateRunInput,
  type RunRecord,
  type RunStore,
} from '@resumegraph/core';
import { byNewest, pageOf } from '../adapters/run-page.js';

/** In-memory owner-scoped `RunStore` for offline tests (no Firestore/emulator). */
export function createInMemoryRunStore(): RunStore {
  const store = new Map<string, RunRecord>();
  let seq = 0;

  return {
    async create(input: CreateRunInput): Promise<RunRecord> {
      const now = new Date().toISOString();
      const record: RunRecord = {
        run_id: `run-${++seq}`,
        owner_id: input.owner_id,
        resume_text: input.resume_text,
        /* Spread, never `job_text: undefined`: a document started from
           scratch has no posting, and Firestore refuses `undefined` as a
           value rather than treating it as absent. */
        ...(input.job_text === undefined ? {} : { job_text: input.job_text }),
        ...(input.resume_source && { resume_source: input.resume_source }),
        ...(input.unattended && { unattended: input.unattended }),
        ...(input.job_label && { job_label: input.job_label }),
        ...(input.funded_by && { funded_by: input.funded_by }),
        status: 'analyzing',
        created_at: now,
        updated_at: now,
      };
      store.set(record.run_id, record);
      return { ...record };
    },
    async get(run_id, owner_id): Promise<RunRecord | null> {
      const r = store.get(run_id);
      if (!r || r.owner_id !== owner_id) return null;
      return { ...r };
    },
    async update(run_id, owner_id, patch): Promise<RunRecord> {
      const r = store.get(run_id);
      if (!r || r.owner_id !== owner_id) {
        throw new Error(`run ${run_id} not found for owner`);
      }
      const updated: RunRecord = {
        ...r,
        ...patch,
        updated_at: new Date().toISOString(),
      };
      /*
       * A key set to `undefined` is a field DELETE, matching what the Firestore
       * adapter does with `FieldValue.delete()`. Spreading alone would leave the
       * key present and undefined here while it vanished in production — the
       * kind of difference that makes a test pass and a deployment not.
       */
      for (const key of Object.keys(patch) as (keyof typeof patch)[]) {
        /* `Partial<RunRecord>`, not `Record<string, unknown>`: a record with
           required fields does not overlap an index signature, so that cast is
           the one TypeScript refuses. Widening to partial is both accepted and
           true — every key becomes optional, which is exactly what makes it
           deletable. */
        if (patch[key] === undefined)
          delete (updated as Partial<RunRecord>)[key];
      }
      store.set(run_id, updated);
      return { ...updated };
    },
    async listByOwner(owner_id) {
      return [...store.values()]
        .filter((r) => r.owner_id === owner_id)
        .map(listedSummary)
        .sort(byNewest);
    },

    async listPageByOwner(owner_id, { limit, cursor }) {
      return pageOf(await this.listByOwner(owner_id), limit, cursor);
    },

    async remove(run_id, owner_id) {
      const record = store.get(run_id);
      if (record?.owner_id === owner_id) store.delete(run_id);
    },

    async removeAllForOwner(owner_id) {
      const owned = [...store.values()].filter((r) => r.owner_id === owner_id);
      for (const r of owned) store.delete(r.run_id);
      return owned.length;
    },
    async claimIncludedLetter(run_id, owner_id) {
      const record = store.get(run_id);
      if (record?.owner_id !== owner_id || !letterIncluded(record))
        return false;
      store.set(run_id, { ...record, included_letter_used: true });
      return true;
    },
    async returnIncludedLetter(run_id, owner_id) {
      const record = store.get(run_id);
      if (record?.owner_id !== owner_id) return;
      const { included_letter_used: _used, ...rest } = record;
      store.set(run_id, rest);
    },
    async claimFirstWriting(run_id, owner_id) {
      const record = store.get(run_id);
      if (record?.owner_id !== owner_id || !firstWritingDue(record))
        return false;
      store.set(run_id, { ...record, first_writing_used: true });
      return true;
    },
    async reassignOwner(run_id, from_owner, to_owner) {
      const record = store.get(run_id);
      if (!record || record.owner_id !== from_owner) return false;
      store.set(run_id, { ...record, owner_id: to_owner });
      return true;
    },
  };
}
