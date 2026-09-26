import { randomUUID } from 'node:crypto';
import {
  currentPeriod,
  DEFAULT_PLAN,
  toRunSummary,
  type CareerProfile,
  type CareerProfileStore,
  type CareerProfileWrite,
  type PendingMerge,
  type PendingMergeStore,
  type CoverLetterStore,
  type CoverLetterView,
  type CreateRunInput,
  type ProfileStore,
  type Purchase,
  type PurchaseStore,
  type RateLimiter,
  type FailureLog,
  type FailureRecord,
  failureExpiry,
  type ResumeFileStore,
  type RunRecord,
  type RunStore,
  type Subscription,
  type SubscriptionStore,
  type Usage,
  type UserProfile,
} from '@cvgs/core';
import type { UsageCounters } from '../metering/counters.js';
import type { PaymentState } from '../payments/state.js';
import { windowOf } from '../metering/rate-limit.js';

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
        /* Spread, never `job_text: undefined`: a document started from
           scratch has no posting, and Firestore refuses `undefined` as a
           value rather than treating it as absent. */
        ...(input.job_text === undefined ? {} : { job_text: input.job_text }),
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
    async remove(run_id, owner_id) {
      const record = store.get(run_id);
      if (record?.owner_id === owner_id) store.delete(run_id);
    },
  };
}

export function createInMemoryCoverLetterStore(): CoverLetterStore {
  const store = new Map<string, { owner_id: string; view: CoverLetterView }>();
  const archivedAt = new Map<string, string>();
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
    async update(owner_id, id, edit) {
      const e = store.get(id);
      if (!e || e.owner_id !== owner_id) return null;
      const { date: _was, ...rest } = e.view;
      e.view = {
        ...rest,
        letter: edit.letter,
        ...(edit.date && { date: edit.date }),
      };
      return { ...e.view };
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
          ...(archivedAt.has(v.id) && { archived_at: archivedAt.get(v.id) }),
        }));
    },
    async setArchived(owner_id, id, archived, at) {
      const e = store.get(id);
      if (!e || e.owner_id !== owner_id) return null;
      if (archived) archivedAt.set(id, archivedAt.get(id) ?? at);
      else archivedAt.delete(id);
      const { letter: _letter, ...summary } = e.view;
      return archivedAt.has(id)
        ? { ...summary, archived_at: archivedAt.get(id) }
        : summary;
    },
    async remove(owner_id, id) {
      const e = store.get(id);
      if (!e || e.owner_id !== owner_id) return false;
      store.delete(id);
      archivedAt.delete(id);
      return true;
    },
    async removeByRun(owner_id, run_id) {
      for (const [id, e] of store) {
        if (e.owner_id === owner_id && e.view.run_id === run_id) {
          store.delete(id);
          archivedAt.delete(id);
        }
      }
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
      // Stored as given — see the port: a field left out is a field cleared.
      store.set(profile.uid, { ...profile });
      return { ...profile };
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

/** The in-process `FailureLog`, with the Firestore adapter's rules. */
export function createInMemoryFailureLog(
  now: () => Date = () => new Date(),
): FailureLog & { all(): FailureRecord[] } {
  const records: FailureRecord[] = [];
  const open = (ownerId: string, subjectId: string) =>
    records.filter(
      (r) =>
        r.owner_id === ownerId &&
        r.subject_id === subjectId &&
        !r.resolved_at &&
        Date.parse(r.expires_at) > now().getTime(),
    );
  return {
    async record(failure) {
      const created = now();
      const earlier =
        failure.owner_id && failure.subject_id
          ? open(failure.owner_id, failure.subject_id).filter(
              (r) => r.process === failure.process,
            ).length
          : 0;
      const record: FailureRecord = {
        ...failure,
        failure_id: randomUUID(),
        attempt: earlier + 1,
        created_at: created.toISOString(),
        expires_at: failureExpiry(created),
      };
      records.push(record);
      return record;
    },
    async latestOpen(ownerId, subjectId, processes) {
      const found = open(ownerId, subjectId)
        .filter((r) => processes.includes(r.process))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return found[0] ?? null;
    },
    async resolve(ownerId, subjectId, process) {
      const resolved_at = now().toISOString();
      for (const r of open(ownerId, subjectId)) {
        if (r.process === process) r.resolved_at = resolved_at;
      }
    },
    all: () => records,
  };
}

/** The in-process `RateLimiter`: the same fixed windows, for one instance. */
export function createInMemoryRateLimiter(
  now: () => Date = () => new Date(),
): RateLimiter {
  const counts = new Map<string, number>();
  return {
    async hit(key, limit, windowSeconds) {
      const { start, resetsInSeconds } = windowOf(
        now().getTime(),
        windowSeconds,
      );
      const slot = `${key}:${start}`;
      const count = counts.get(slot) ?? 0;
      if (count >= limit) {
        return { allowed: false, retryAfterSeconds: resetsInSeconds };
      }
      counts.set(slot, count + 1);
      return { allowed: true };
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
    // Credits are carried across the month roll; `count` is not. Same rule as
    // the Firestore counters, because the meter's tests run against this one.
    const credit_balance = existing?.credit_balance ?? 0;
    return existing && existing.period === period
      ? { ...existing, credit_balance }
      : {
          uid,
          plan: existing?.plan ?? DEFAULT_PLAN,
          period,
          count: 0,
          source_additions: 0,
          credit_balance,
        };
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

export function createInMemorySubscriptionStore(): SubscriptionStore {
  const store = new Map<string, Subscription>();
  return {
    async get(uid) {
      return store.get(uid) ?? null;
    },
    async upsert(subscription) {
      store.set(subscription.uid, { ...subscription });
      return { ...subscription };
    },
  };
}

export function createInMemoryPurchaseStore(): PurchaseStore {
  const store = new Map<string, Purchase>();
  return {
    async record(purchase) {
      store.set(purchase.id, { ...purchase });
      return { ...purchase };
    },
    async listByOwner(owner_id) {
      return [...store.values()]
        .filter((p) => p.owner_id === owner_id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(({ id, item, amount_cents, currency, status, created_at }) => ({
          id,
          item,
          amount_cents,
          currency,
          status,
          created_at,
        }));
    },
    async markRefunded(provider_reference) {
      for (const [id, p] of store) {
        if (p.provider_reference === provider_reference) {
          store.set(id, { ...p, status: 'refunded' });
        }
      }
    },
  };
}

/**
 * In-memory `PaymentState`. Single-threaded, so the atomicity the Firestore
 * implementation buys with a transaction is free here — which is the point: the
 * apply logic is written once and its tests exercise the same code path.
 */
export function createInMemoryPaymentState(
  subscriptions: SubscriptionStore,
  purchases: PurchaseStore,
  counters: UsageCounters,
  now: () => Date = () => new Date(),
): PaymentState {
  const applied = new Set<string>();
  const recorded = new Map<string, Purchase>();

  return {
    async applyOnce(event_id, uid, mutate, options) {
      if (applied.has(event_id)) return false;
      applied.add(event_id);

      const purchase = options?.purchaseByReference
        ? ([...recorded.values()].find(
            (p) => p.provider_reference === options.purchaseByReference,
          ) ?? null)
        : null;

      const change = mutate({
        subscription: await subscriptions.get(uid),
        usage: await counters.read(uid),
        purchase,
      });

      if (change.subscription) await subscriptions.upsert(change.subscription);
      if (change.usage) {
        const next = change.usage;
        await counters.withUsage(uid, () => ({ next, value: undefined }));
      }
      for (const record of [change.purchase, change.updated_purchase]) {
        if (!record) continue;
        recorded.set(record.id, record);
        await purchases.record(record);
      }
      void now;
      return true;
    },
  };
}

/**
 * In-memory `CareerProfileStore`.
 *
 * Implements the conflict rule too, not just the happy path: a fake that always
 * accepts a write would let every route test pass while the one behavior the
 * version field exists for went untested.
 */
export function createInMemoryCareerProfileStore(): CareerProfileStore {
  const store = new Map<string, CareerProfile>();

  return {
    async get(owner_id): Promise<CareerProfile | null> {
      const found = store.get(owner_id);
      return found ? structuredClone(found) : null;
    },

    async put(profile, base_version): Promise<CareerProfileWrite> {
      const current = store.get(profile.owner_id);
      const expected = current?.version ?? 0;
      if (expected !== base_version) {
        // `current` exists whenever expected !== 0; a mismatch against 0 means
        // someone else created the record between the caller's read and write.
        return {
          ok: false,
          reason: 'conflict',
          current: structuredClone(current as CareerProfile),
        };
      }
      const now = new Date().toISOString();
      const next: CareerProfile = {
        ...profile,
        version: expected + 1,
        created_at: current?.created_at ?? now,
        updated_at: now,
      };
      store.set(profile.owner_id, next);
      return { ok: true, profile: structuredClone(next) };
    },

    async remove(owner_id): Promise<void> {
      store.delete(owner_id);
    },
  };
}

/**
 * In-memory `PendingMergeStore`.
 *
 * Enforces expiry on read exactly as the Firestore adapter does, so a test can
 * exercise the forgotten-proposal path without waiting for a TTL.
 */
export function createInMemoryPendingMergeStore(
  now: () => Date = () => new Date(),
): PendingMergeStore {
  const store = new Map<string, PendingMerge>();
  return {
    async create(merge) {
      store.set(merge.id, structuredClone(merge));
      return structuredClone(merge);
    },
    async get(id, owner_id) {
      const found = store.get(id);
      if (!found || found.owner_id !== owner_id) return null;
      if (Date.parse(found.expires_at) <= now().getTime()) return null;
      return structuredClone(found);
    },
    async remove(id, owner_id) {
      const found = store.get(id);
      if (found?.owner_id === owner_id) store.delete(id);
    },
  };
}
