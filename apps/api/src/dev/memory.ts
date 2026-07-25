import { randomUUID } from 'node:crypto';
import {
  currentPeriod,
  toRunSummary,
  type CoverLetterStore,
  type CoverLetterView,
  type CreateRunInput,
  type ProfileStore,
  type ResumeFileStore,
  type RunRecord,
  type RunStore,
  type SourceResume,
  type SourceResumeStore,
  type StoredSourceResume,
  type Usage,
  type UserProfile,
} from '@cvgs/core';
import type { UsageCounters } from '../metering/counters.js';

/**
 * In-memory adapters for a **no-Firebase dev run** (`CVGS_STORE=memory`). State
 * lives in the process and resets on restart — never for production. Lets the
 * whole stack run with only an Anthropic key (no emulator/Java, no Firestore).
 */

export function createInMemoryRunStore(): RunStore {
  const store = new Map<string, RunRecord>();
  return {
    async create(input: CreateRunInput) {
      const now = new Date().toISOString();
      const record: RunRecord = {
        run_id: randomUUID(),
        owner_id: input.owner_id,
        resume_text: input.resume_text,
        job_text: input.job_text,
        status: 'analyzing',
        created_at: now,
        updated_at: now,
      };
      store.set(record.run_id, record);
      return { ...record };
    },
    async get(run_id, owner_id) {
      const r = store.get(run_id);
      return r && r.owner_id === owner_id ? { ...r } : null;
    },
    async update(run_id, owner_id, patch) {
      const r = store.get(run_id);
      if (!r || r.owner_id !== owner_id) throw new Error('run not found');
      const updated: RunRecord = {
        ...r,
        ...patch,
        updated_at: new Date().toISOString(),
      };
      store.set(run_id, updated);
      return { ...updated };
    },
    async listByOwner(owner_id) {
      return [...store.values()]
        .filter((r) => r.owner_id === owner_id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toRunSummary);
    },
  };
}

export function createInMemoryCoverLetterStore(): CoverLetterStore {
  const store = new Map<string, { owner_id: string; view: CoverLetterView }>();
  return {
    async save(input) {
      const view: CoverLetterView = {
        id: randomUUID(),
        run_id: input.run_id,
        created_at: new Date().toISOString(),
        target_role: input.target_role,
        letter: input.letter,
      };
      store.set(view.id, { owner_id: input.owner_id, view });
      return { ...view };
    },
    async getById(owner_id, id) {
      const e = store.get(id);
      return e && e.owner_id === owner_id ? { ...e.view } : null;
    },
    async listByOwner(owner_id) {
      return [...store.values()]
        .filter((e) => e.owner_id === owner_id)
        .map((e) => e.view)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((v) => ({
          id: v.id,
          run_id: v.run_id,
          created_at: v.created_at,
          target_role: v.target_role,
        }));
    },
  };
}

export function createInMemorySourceResumeStore(): SourceResumeStore {
  const store = new Map<
    string,
    { owner_id: string; seq: number; record: StoredSourceResume }
  >();
  let seq = 0;
  const summary = (r: StoredSourceResume): SourceResume => ({
    id: r.id,
    filename: r.filename,
    content_type: r.content_type,
    created_at: r.created_at,
  });

  return {
    async record(input) {
      const record: StoredSourceResume = {
        id: randomUUID(),
        resume_ref: input.resume_ref,
        filename: input.filename,
        content_type: input.content_type as SourceResume['content_type'],
        created_at: new Date().toISOString(),
      };
      store.set(record.id, { owner_id: input.owner_id, seq: seq++, record });
      return summary(record);
    },
    async listByOwner(owner_id, limit) {
      return (
        [...store.values()]
          .filter((e) => e.owner_id === owner_id)
          // Insertion order breaks created_at ties: several entries recorded in
          // the same millisecond must still list newest-first, not arbitrarily.
          .sort(
            (a, b) =>
              b.record.created_at.localeCompare(a.record.created_at) ||
              b.seq - a.seq,
          )
          .slice(0, limit)
          .map((e) => summary(e.record))
      );
    },
    async getById(owner_id, id) {
      const e = store.get(id);
      return e && e.owner_id === owner_id ? { ...e.record } : null;
    },
  };
}

export function createInMemoryProfileStore(): ProfileStore {
  const store = new Map<string, UserProfile>();
  return {
    async get(uid) {
      return store.get(uid) ?? null;
    },
    async upsert(profile) {
      const merged = { ...store.get(profile.uid), ...profile };
      store.set(profile.uid, merged);
      return merged;
    },
  };
}

export function createInMemoryFileStore(): ResumeFileStore {
  const store = new Map<string, Uint8Array>();
  return {
    async put(key, data) {
      store.set(key, data);
      return { key };
    },
    async get(key) {
      return store.get(key) ?? null;
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

export function createInMemoryUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const store = new Map<string, Usage>();
  const normalize = (uid: string): Usage => {
    const period = currentPeriod(now());
    const existing = store.get(uid);
    return existing && existing.period === period
      ? existing
      : { uid, plan: existing?.plan ?? 'free', period, count: 0 };
  };
  return {
    async withUsage(uid, mutate) {
      const { next, value } = mutate(normalize(uid));
      store.set(uid, next);
      return value;
    },
    async read(uid) {
      return normalize(uid);
    },
  };
}
