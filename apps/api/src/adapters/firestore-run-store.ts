import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import {
  GapReportSchema,
  JobSpecSchema,
  ResumePresentationSchema,
  TailoredResumeSchema,
  firstWritingDue,
  letterIncluded,
  toRunSummary,
  type CreateRunInput,
  type RunRecord,
  type RunStore,
  type RunSummary,
} from '@resumegraph/core';
import {
  FieldPath,
  FieldValue,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';
import {
  byNewest,
  decodeCursor,
  encodeCursor,
  storedSummary,
} from './run-page.js';

const COLLECTION = 'runs';

/** What a listing reads of each run: never the resume or the answers. */
const LISTED_FIELDS = [
  'summary',
  'updated_at',
  'funded_by',
  'included_letter_used',
];

/**
 * A patch, with every key the caller set to `undefined` turned into a field
 * DELETE.
 *
 * `merge: true` is the right default — a patch names what it changes and leaves
 * the rest alone — but it leaves no way to say "this field should stop
 * existing", and Firestore refuses `undefined` as a value outright rather than
 * reading it as absence (the same rule `create` above spreads around).
 *
 * A key that is PRESENT and undefined is the caller asking for removal;
 * a key that is absent is the caller not mentioning the field. `Partial<T>`
 * cannot tell those apart in the type system, but `in` tells them apart at
 * runtime, which is where the distinction is needed. Clearing a document's name
 * is the first caller to want it: storing `''` instead would leave a name that
 * is present and blank, and every surface would then have to decide for itself
 * whether that counted as named.
 */
function withDeletes(patch: object): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(patch).map(([k, v]) => [
      k,
      v === undefined ? FieldValue.delete() : v,
    ]),
  );
}

/** A run as stored: the record, and the summary a listing reads instead of it. */
type StoredRun = RunRecord & { summary?: RunSummary };

/**
 * A stored run as the record, its schema-backed fields read through their
 * schemas.
 *
 * A run is written once and read for as long as it is kept, so a field one of
 * those schemas gained since is absent from every older run, and only parsing
 * applies its default. A cast hands the route a `result` or `job_spec` shaped
 * like the day it was written.
 */
function fromStored({ summary: _summary, ...data }: StoredRun): RunRecord {
  return {
    ...data,
    ...(data.job_spec && { job_spec: JobSpecSchema.parse(data.job_spec) }),
    ...(data.gap_report && {
      gap_report: GapReportSchema.parse(data.gap_report),
    }),
    ...(data.result && { result: TailoredResumeSchema.parse(data.result) }),
    ...(data.presentation && {
      presentation: ResumePresentationSchema.parse(data.presentation),
    }),
  };
}

/**
 * The summaries of listed runs, read from each run's stored `summary`.
 *
 * A run written before summaries were stored has none. It is read in full once,
 * summarized, and given one, so the next listing does not read it again.
 */
async function summariesOf(
  docs: QueryDocumentSnapshot[],
): Promise<RunSummary[]> {
  const missing = docs.filter((d) => !d.get('summary'));
  const backfilled = new Map<string, RunSummary>();
  if (missing.length > 0) {
    const full = await getDb().getAll(...missing.map((d) => d.ref));
    await Promise.all(
      full.map(async (snap) => {
        const summary = storedSummary(
          toRunSummary(fromStored(snap.data() as StoredRun)),
        );
        backfilled.set(snap.id, summary);
        await snap.ref.update({ summary });
      }),
    );
  }
  /* `updated_at` beside the stored summary, never in it: every autosave moves
     it, and the stored summary is rewritten only when a listing would change.
     The included letter is read the same way, so runs bought before it existed
     have it with no backfill. */
  return docs.map((d) => ({
    ...(backfilled.get(d.id) ?? (d.get('summary') as RunSummary)),
    updated_at: d.get('updated_at') as string | undefined,
    ...(letterIncluded({
      funded_by: d.get('funded_by'),
      included_letter_used: d.get('included_letter_used'),
    }) && { letter_included: true }),
  }));
}

/**
 * `RunStore` backed by Firestore (`runs/{run_id}`). Owner-scoped: `get`/`update`
 * require the `owner_id` and yield nothing for a mismatch — defense in depth atop
 * the security rules. The full server-side state (including resume PII) lives in
 * the doc, so it never round-trips through the client.
 */
export function createFirestoreRunStore(): RunStore {
  const collection = () => getDb().collection(COLLECTION);

  return {
    async create(input: CreateRunInput): Promise<RunRecord> {
      const now = new Date().toISOString();
      const record: RunRecord = {
        run_id: randomUUID(),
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
      await collection()
        .doc(record.run_id)
        .set({ ...record, summary: storedSummary(toRunSummary(record)) });
      return record;
    },

    async get(run_id, owner_id): Promise<RunRecord | null> {
      const snap = await collection().doc(run_id).get();
      if (!snap.exists) return null;
      const data = snap.data() as StoredRun;
      return data.owner_id === owner_id ? fromStored(data) : null;
    },

    async update(run_id, owner_id, patch): Promise<RunRecord> {
      const ref = collection().doc(run_id);
      const snap = await ref.get();
      if (!snap.exists || (snap.data() as RunRecord).owner_id !== owner_id) {
        throw new Error(`run ${run_id} not found for owner`);
      }
      /*
       * Each field in the patch is REPLACED whole, not merged into.
       *
       * `merge: true` merges nested maps, so a field that disappeared from a new
       * `result` or `presentation` kept its old value in storage — while the
       * in-memory stores the tests run on replace, so every test passed. A
       * translation replacing the whole resume is exactly that case. Naming the
       * fields keeps every OTHER field of the run untouched, which is all the
       * merge was ever for.
       */
      await ref.set(
        { ...withDeletes(patch), updated_at: new Date().toISOString() },
        { mergeFields: [...Object.keys(patch), 'updated_at'] },
      );
      const after = await ref.get();
      const stored = after.get('summary') as RunSummary | undefined;
      const record = fromStored(after.data() as StoredRun);
      /* Only when it changed: an editor autosave changes nothing a listing
         shows, and should not pay a second write for it. */
      const summary = storedSummary(toRunSummary(record));
      if (!isDeepStrictEqual(stored, summary)) await ref.update({ summary });
      return record;
    },

    async listByOwner(owner_id) {
      const snap = await collection()
        .where('owner_id', '==', owner_id)
        .select(...LISTED_FIELDS)
        .get();
      return (await summariesOf(snap.docs)).sort(byNewest);
    },

    async listPageByOwner(owner_id, { limit, cursor }) {
      let query = collection()
        .where('owner_id', '==', owner_id)
        .orderBy('created_at', 'desc')
        .orderBy(FieldPath.documentId(), 'desc')
        .select(...LISTED_FIELDS);
      const after = cursor ? decodeCursor(cursor) : null;
      if (after) query = query.startAfter(after.created_at, after.run_id);
      // One more than asked, to know whether there is a next page.
      const snap = await query.limit(limit + 1).get();
      const items = await summariesOf(snap.docs.slice(0, limit));
      const last = items.at(-1);
      return snap.size > limit && last
        ? { items, next_cursor: encodeCursor(last) }
        : { items };
    },

    async remove(run_id, owner_id) {
      /*
       * Read before deleting, so a run belonging to somebody else is a no-op
       * rather than a deletion. Every other read here is owner-scoped the same
       * way; a `delete` by id alone would be the one operation in this store
       * that took the caller's word for whose document it was.
       */
      const ref = collection().doc(run_id);
      const snap = await ref.get();
      const record = snap.data() as RunRecord | undefined;
      if (!record || record.owner_id !== owner_id) return;
      await ref.delete();
    },

    async removeAllForOwner(owner_id) {
      return deleteMatching(collection().where('owner_id', '==', owner_id));
    },

    /* In a transaction, so two letters asked for at once cannot both be the
       included one. Neither moves `updated_at`: the resume did not change. */
    async claimIncludedLetter(run_id, owner_id) {
      const ref = collection().doc(run_id);
      return getDb().runTransaction(async (tx) => {
        const record = (await tx.get(ref)).data() as RunRecord | undefined;
        if (record?.owner_id !== owner_id || !letterIncluded(record))
          return false;
        tx.update(ref, { included_letter_used: true });
        return true;
      });
    },

    async returnIncludedLetter(run_id, owner_id) {
      const ref = collection().doc(run_id);
      await getDb().runTransaction(async (tx) => {
        const record = (await tx.get(ref)).data() as RunRecord | undefined;
        if (record?.owner_id !== owner_id) return;
        tx.update(ref, { included_letter_used: FieldValue.delete() });
      });
    },

    async claimFirstWriting(run_id, owner_id) {
      const ref = collection().doc(run_id);
      return getDb().runTransaction(async (tx) => {
        const record = (await tx.get(ref)).data() as RunRecord | undefined;
        if (record?.owner_id !== owner_id || !firstWritingDue(record))
          return false;
        tx.update(ref, { first_writing_used: true });
        return true;
      });
    },

    /* Read and write in one transaction, so the owner check cannot race a
       second claim of the same document. */
    async reassignOwner(run_id, from_owner, to_owner) {
      const ref = collection().doc(run_id);
      return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const record = snap.data() as RunRecord | undefined;
        if (!record || record.owner_id !== from_owner) return false;
        tx.update(ref, {
          owner_id: to_owner,
          updated_at: new Date().toISOString(),
        });
        return true;
      });
    },
  };
}
