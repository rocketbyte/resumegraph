import { randomUUID } from 'node:crypto';
import {
  currentPeriod,
  type CreateRunInput,
  type ProfileStore,
  type ResumeFileStore,
  type RunRecord,
  type RunStore,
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
