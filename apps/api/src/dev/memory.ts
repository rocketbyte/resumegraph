import { randomUUID } from 'node:crypto';
import {
  type AssessmentResult,
  type AssessmentResultStore,
  type ActivityRecord,
  type ApplicationRecord,
  type ApplicationStore,
  type Page,
  currentPeriod,
  rollUsage,
  firstWritingDue,
  letterIncluded,
  listedSummary,
  type CareerProfile,
  type CareerProfileStore,
  type CareerProfileWrite,
  type DeletionLedger,
  type DeletionRecord,
  type FinancialRecordHold,
  type IdentityDirectory,
  type GuestSession,
  type GuestSessionStore,
  GUEST_LIMITS,
  type ResumeVersion,
  type ResumeVersionStore,
  type SharedResume,
  type SharedResumeStore,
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
  type InterviewRound,
  type InterviewRoundStore,
  type CalendarConnection,
  type CalendarConnectionStore,
  type CalendarSuggestion,
  type CalendarSuggestionStore,
  type CalendarSyncJob,
  type Reminder,
  type ReminderStore,
  claimRefusal,
  redeemCoupon,
  type Coupon,
  type CouponStore,
  codeIsLive,
  type Commission,
  type Referral,
  type ReferralCode,
  type ReferralStore,
} from '@resumegraph/core';
import type { UsageCounters } from '../metering/counters.js';
import type { PaymentState } from '../payments/state.js';
import { windowOf } from '../metering/rate-limit.js';
import {
  byNewest as bySortNewest,
  decodeSortCursor,
  encodeSortCursor,
  type SortCursor,
} from '../adapters/application-page.js';
import { byNewest, pageOf } from '../adapters/run-page.js';

/**
 * In-memory adapters for a **no-Firebase dev run** (`CVGS_STORE=memory`). State
 * lives in the process and resets on restart — never for production. Lets the
 * whole stack run with only an Anthropic key (no emulator/Java, no Firestore).
 */

/** Delete every entry `matches` accepts; yields how many. */
function removeWhere<K, V>(
  map: Map<K, V>,
  matches: (value: V, key: K) => boolean,
): number {
  let removed = 0;
  for (const [key, value] of map) {
    if (matches(value, key)) {
      map.delete(key);
      removed += 1;
    }
  }
  return removed;
}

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
      return removeWhere(store, (r) => r.owner_id === owner_id);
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
      store.set(run_id, {
        ...record,
        owner_id: to_owner,
        updated_at: new Date().toISOString(),
      });
      return true;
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
      const removed: string[] = [];
      for (const [id, e] of store) {
        if (e.owner_id === owner_id && e.view.run_id === run_id) {
          store.delete(id);
          archivedAt.delete(id);
          removed.push(id);
        }
      }
      return removed;
    },
    async removeAllForOwner(owner_id) {
      return removeWhere(store, (e) => e.owner_id === owner_id);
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
    async remove(uid) {
      return store.delete(uid);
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
    async deletePrefix(prefix) {
      return removeWhere(store, (_, key) => key.startsWith(prefix));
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
    async removeAllForOwner(ownerId) {
      const before = records.length;
      records.splice(
        0,
        records.length,
        ...records.filter((r) => r.owner_id !== ownerId),
      );
      return before - records.length;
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
    async forget(keyPrefix) {
      return removeWhere(counts, (_, key) => key.startsWith(keyPrefix));
    },
  };
}

export function createInMemoryUsageCounters(
  now: () => Date = () => new Date(),
): UsageCounters {
  const store = new Map<string, Usage>();
  const normalize = (uid: string): Usage =>
    rollUsage(uid, store.get(uid), currentPeriod(now()));
  return {
    async withUsage(uid, mutate) {
      const { next, value } = mutate(normalize(uid));
      store.set(uid, next);
      return value;
    },
    async read(uid) {
      return normalize(uid);
    },
    async remove(uid) {
      return store.delete(uid);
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
    async listBillingToStop(limit) {
      return [...store.values()]
        .filter((s) => s.refunded_at && !s.billing_stopped_at)
        .slice(0, limit)
        .map((s) => ({ ...s }));
    },
    async listOpen(after, limit) {
      return [...store.values()]
        .filter((s) => s.status !== 'ended' && (!after || s.uid > after))
        .sort((a, b) => a.uid.localeCompare(b.uid))
        .slice(0, limit)
        .map((s) => ({ ...s }));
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
  /** The referral data, shared with `createInMemoryReferralStore` (#160). */
  referrals: InMemoryReferralData = newReferralData(),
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

      const referral = referrals.referrals.get(uid) ?? null;
      const commission = purchase
        ? (referrals.commissions.get(purchase.id) ?? null)
        : null;
      const change = mutate({
        subscription: await subscriptions.get(uid),
        usage: await counters.read(uid),
        purchase,
        referral: referral && structuredClone(referral),
        commission: commission && structuredClone(commission),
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
      if (change.referral) referrals.referrals.set(uid, change.referral);
      if (change.commission) {
        referrals.commissions.set(change.commission.id, change.commission);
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
    async removeAllForOwner(owner_id) {
      return removeWhere(store, (m) => m.owner_id === owner_id);
    },
  };
}

/** In-memory `IdentityDirectory`: records what was done, for dev and tests. */
export function createInMemoryIdentityDirectory(): IdentityDirectory & {
  suspended: Set<string>;
  removed: Set<string>;
  /** Uids that are guests — anonymous accounts. Tests add to it. */
  anonymous: Set<string>;
} {
  const suspended = new Set<string>();
  const removed = new Set<string>();
  const anonymous = new Set<string>();
  return {
    suspended,
    removed,
    anonymous,
    async suspend(uid) {
      suspended.add(uid);
    },
    async remove(uid) {
      removed.add(uid);
    },
    async isAnonymous(uid) {
      return anonymous.has(uid) && !removed.has(uid);
    },
  };
}

/** In-memory `GuestSessionStore` with the Firestore adapter's rules. */
export function createInMemoryGuestSessionStore(): GuestSessionStore {
  const store = new Map<string, GuestSession>();
  return {
    async touch(uid, now) {
      if (store.has(uid)) return;
      const expires = new Date(
        now.getTime() + GUEST_LIMITS.session_days * 24 * 60 * 60 * 1000,
      );
      store.set(uid, {
        uid,
        created_at: now.toISOString(),
        expires_at: expires.toISOString(),
      });
    },
    async expired(now, limit) {
      return [...store.values()]
        .filter((s) => s.expires_at <= now.toISOString())
        .sort((a, b) => a.expires_at.localeCompare(b.expires_at))
        .slice(0, limit)
        .map((s) => ({ ...s }));
    },
    async remove(uid) {
      return store.delete(uid);
    },
  };
}

/** In-memory `DeletionLedger` with the Firestore adapter's rules. */
export function createInMemoryDeletionLedger(): DeletionLedger & {
  all(): DeletionRecord[];
} {
  const store = new Map<string, DeletionRecord>();
  return {
    async get(uid) {
      const found = store.get(uid);
      return found ? structuredClone(found) : null;
    },
    async begin(uid, now) {
      const found = store.get(uid);
      if (found) return structuredClone(found);
      const record: DeletionRecord = {
        uid,
        status: 'pending',
        requested_at: now.toISOString(),
        due_at: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
        attempts: 0,
        erased: {},
      };
      store.set(uid, record);
      return structuredClone(record);
    },
    async save(record) {
      store.set(record.uid, structuredClone(record));
    },
    async due(now, limit) {
      return [...store.values()]
        .filter((r) => r.due_at !== undefined && r.due_at <= now.toISOString())
        .sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''))
        .slice(0, limit)
        .map((r) => structuredClone(r));
    },
    all: () => [...store.values()],
  };
}

/** In-memory `FinancialRecordHold`: remembers the expiry stamped per account. */
export function createInMemoryFinancialHold(): FinancialRecordHold & {
  held: Map<string, Date>;
} {
  const held = new Map<string, Date>();
  return {
    held,
    async hold(uid, until) {
      held.set(uid, until);
      return {
        subscriptions: 0,
        purchases: 0,
        payment_events: 0,
        commissions: 0,
      };
    },
  };
}

/** In-memory `ResumeVersionStore` with the Firestore adapter's rules. */
export function createInMemoryResumeVersionStore(): ResumeVersionStore & {
  all(): ResumeVersion[];
} {
  const store = new Map<string, ResumeVersion>();
  const key = (runId: string, language: string) => `${runId}__${language}`;
  const ofRun = (runId: string, ownerId: string) =>
    [...store.values()].filter(
      (v) => v.run_id === runId && v.owner_id === ownerId,
    );
  return {
    async get(runId, ownerId, language) {
      const found = store.get(key(runId, language));
      return found && found.owner_id === ownerId
        ? structuredClone(found)
        : null;
    },
    async list(runId, ownerId) {
      return ofRun(runId, ownerId).map(
        ({ language, lineage, content_hash }) => ({
          language,
          lineage,
          content_hash,
        }),
      );
    },
    async listFull(runId, ownerId) {
      return ofRun(runId, ownerId).map((v) => structuredClone(v));
    },
    async put(version) {
      assertFirestoreStorable(version);
      store.set(
        key(version.run_id, version.language),
        structuredClone(version),
      );
    },
    async removeByRun(runId, ownerId) {
      return removeWhere(
        store,
        (v) => v.run_id === runId && v.owner_id === ownerId,
      );
    },
    async removeAllForOwner(ownerId) {
      return removeWhere(store, (v) => v.owner_id === ownerId);
    },
    all: () => [...store.values()],
  };
}

export function createInMemorySharedResumeStore(): SharedResumeStore & {
  all(): SharedResume[];
} {
  const store = new Map<string, SharedResume>();
  const ofRun = (ownerId: string, runId: string) =>
    [...store.values()].find(
      (s) => s.owner_id === ownerId && s.run_id === runId,
    );
  return {
    async getByLink(linkId) {
      const found = store.get(linkId);
      return found ? structuredClone(found) : null;
    },
    async getByRun(ownerId, runId) {
      const found = ofRun(ownerId, runId);
      return found ? structuredClone(found) : null;
    },
    async put(share) {
      assertFirestoreStorable(share);
      store.set(share.link_id, structuredClone(share));
    },
    async listByOwner(ownerId) {
      return [...store.values()]
        .filter((s) => s.owner_id === ownerId)
        .map((s) => structuredClone(s));
    },
    async countView(linkId, at) {
      const found = store.get(linkId);
      if (!found) return false;
      store.set(linkId, {
        ...found,
        view_count: found.view_count + 1,
        last_viewed_at: at,
      });
      return true;
    },
    async removeByRun(ownerId, runId) {
      return removeWhere(
        store,
        (s) => s.owner_id === ownerId && s.run_id === runId,
      );
    },
    async removeAllForOwner(ownerId) {
      return removeWhere(store, (s) => s.owner_id === ownerId);
    },
    all: () => [...store.values()],
  };
}

/**
 * Refuse what Firestore refuses, so a shape only production would reject fails
 * in the in-memory suite too. Firestore stores no array directly inside another
 * array — a version once stored its translation memory that way, and every
 * test passed while every save in production failed.
 */
function assertFirestoreStorable(value: unknown, inArray = false): void {
  if (Array.isArray(value)) {
    if (inArray) {
      throw new Error('Firestore cannot store an array inside an array');
    }
    for (const item of value) assertFirestoreStorable(item, true);
  } else if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) assertFirestoreStorable(item);
  }
}

/** Page an already-filtered list the way the Firestore store pages a query. */
function pageInMemory<T>(
  items: T[],
  key: (item: T) => SortCursor,
  limit: number,
  cursor: string | undefined,
): Page<T> {
  const sorted = [...items].sort((a, b) => bySortNewest(key(a), key(b)));
  const after = cursor ? decodeSortCursor(cursor) : null;
  const rest = after
    ? sorted.filter((item) => bySortNewest(key(item), after) > 0)
    : sorted;
  const page = rest.slice(0, limit);
  const last = page.at(-1);
  return rest.length > limit && last
    ? { items: page, next_cursor: encodeSortCursor(key(last)) }
    : { items: page };
}

export function createInMemoryApplicationStore(): ApplicationStore {
  const records = new Map<string, ApplicationRecord>();
  const activity = new Map<string, ActivityRecord>();
  const owned = (id: string, owner_id: string) => {
    const record = records.get(id);
    return record && record.owner_id === owner_id ? record : null;
  };
  const dropActivity = (match: (e: ActivityRecord) => boolean) => {
    let count = 0;
    for (const [id, entry] of activity) {
      if (match(entry)) {
        activity.delete(id);
        count++;
      }
    }
    return count;
  };
  const copy = <T>(value: T): T => structuredClone(value);

  return {
    async create(record, entries) {
      if (records.has(record.id)) throw new Error('already exists');
      records.set(record.id, copy(record));
      for (const entry of entries) activity.set(entry.id, copy(entry));
    },
    async get(owner_id, id) {
      const record = owned(id, owner_id);
      return record ? copy(record) : null;
    },
    async list(owner_id, { archived, limit, cursor }) {
      const mine = [...records.values()].filter(
        (r) => r.owner_id === owner_id && r.archived === archived,
      );
      const page = pageInMemory(
        mine,
        (r) => ({ sort: r.updated_at, id: r.id }),
        limit,
        cursor,
      );
      return { ...page, items: page.items.map(copy) };
    },
    async mutate(owner_id, id, fn) {
      const current = owned(id, owner_id);
      if (!current) return null;
      const decision = fn(copy(current));
      if (decision === 'unchanged') return copy(current);
      records.set(id, copy(decision.next));
      for (const entry of decision.put ?? [])
        activity.set(entry.id, copy(entry));
      for (const entryId of decision.remove ?? []) activity.delete(entryId);
      return copy(decision.next);
    },
    async countActive(owner_id) {
      return [...records.values()].filter(
        (r) => r.owner_id === owner_id && !r.archived,
      ).length;
    },
    async getActivity(owner_id, application_id, entry_id) {
      const entry = activity.get(entry_id);
      return entry &&
        entry.owner_id === owner_id &&
        entry.application_id === application_id
        ? copy(entry)
        : null;
    },
    async listActivity(owner_id, application_id, { limit, cursor }) {
      const mine = [...activity.values()].filter(
        (e) => e.owner_id === owner_id && e.application_id === application_id,
      );
      const page = pageInMemory(
        mine,
        (e) => ({ sort: e.at, id: e.id }),
        limit,
        cursor,
      );
      return { ...page, items: page.items.map(copy) };
    },
    async remove(owner_id, id) {
      if (!owned(id, owner_id)) return false;
      dropActivity((e) => e.owner_id === owner_id && e.application_id === id);
      records.delete(id);
      return true;
    },
    async removeAllForOwner(owner_id) {
      let count = 0;
      for (const [id, record] of records) {
        if (record.owner_id === owner_id) {
          records.delete(id);
          count++;
        }
      }
      return count;
    },
    async removeAllActivityForOwner(owner_id) {
      return dropActivity((e) => e.owner_id === owner_id);
    },
  };
}

/** Changes waiting for Google, held where the round store can write them too. */
export type InMemoryCalendarJobs = Map<string, CalendarSyncJob>;

export function createInMemoryInterviewRoundStore(
  jobs: InMemoryCalendarJobs = new Map(),
): InterviewRoundStore {
  const keep = (job: CalendarSyncJob | undefined) => {
    if (job) jobs.set(job.id, { ...job });
  };
  const rounds = new Map<string, InterviewRound>();
  const copy = <T>(value: T): T => structuredClone(value);
  const mine = (owner_id: string) =>
    [...rounds.values()]
      .filter((r) => r.owner_id === owner_id)
      .sort(
        (a, b) =>
          a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id),
      );
  const owned = (id: string, owner_id: string) => {
    const round = rounds.get(id);
    return round && round.owner_id === owner_id ? round : null;
  };
  const dropWhere = (match: (r: InterviewRound) => boolean) => {
    let count = 0;
    for (const [id, round] of rounds) {
      if (match(round)) {
        rounds.delete(id);
        count++;
      }
    }
    return count;
  };
  return {
    async create(round, job) {
      if (rounds.has(round.id)) throw new Error('already exists');
      rounds.set(round.id, copy(round));
      keep(job);
    },
    async get(owner_id, id) {
      const round = owned(id, owner_id);
      return round ? copy(round) : null;
    },
    async listForApplication(owner_id, application_id) {
      return mine(owner_id)
        .filter((r) => r.application_id === application_id)
        .map(copy);
    },
    async listInWindow(owner_id, from, to) {
      return mine(owner_id)
        .filter((r) => r.starts_at >= from && r.starts_at < to)
        .map(copy);
    },
    async listByGoogleEvents(owner_id, event_ids) {
      return mine(owner_id)
        .filter((r) => r.google && event_ids.includes(r.google.event_id))
        .map(copy);
    },
    async listAllForOwner(owner_id) {
      return mine(owner_id).map(copy);
    },
    async update(owner_id, id, fn, jobOf) {
      const current = owned(id, owner_id);
      if (!current) return null;
      const next = fn(copy(current));
      if (next === 'unchanged') return copy(current);
      rounds.set(id, copy(next));
      keep(jobOf?.(current, next));
      return copy(next);
    },
    async remove(owner_id, id, jobOf) {
      const round = owned(id, owner_id);
      if (!round) return false;
      rounds.delete(id);
      keep(jobOf?.(round));
      return true;
    },
    async removeForApplication(owner_id, application_id, jobOf) {
      const going = mine(owner_id).filter(
        (r) => r.application_id === application_id,
      );
      for (const round of going) {
        rounds.delete(round.id);
        keep(jobOf?.(round));
      }
      return going.length;
    },
    async removeAllForOwner(owner_id) {
      return dropWhere((r) => r.owner_id === owner_id);
    },
  };
}

export function createInMemoryCalendarConnectionStore(
  jobs: InMemoryCalendarJobs = new Map(),
): CalendarConnectionStore {
  const connections = new Map<string, CalendarConnection>();
  const copy = <T>(value: T): T => structuredClone(value);
  return {
    async get(owner_id) {
      return copy(connections.get(owner_id) ?? null);
    },
    async update(owner_id, fn) {
      const next = fn(copy(connections.get(owner_id) ?? null));
      if (next) connections.set(owner_id, copy(next));
      return copy(connections.get(owner_id) ?? null);
    },
    async findByChannel(channel_id) {
      return copy(
        [...connections.values()].find((c) => c.channel?.id === channel_id) ??
          null,
      );
    },
    async due(now, limit) {
      return [...connections.values()]
        .filter((c) => c.next_sync_at && c.next_sync_at <= now.toISOString())
        .slice(0, limit)
        .map((c) => c.owner_id);
    },
    async remove(owner_id) {
      return connections.delete(owner_id);
    },
    async putJobs(list) {
      for (const job of list) jobs.set(job.id, { ...job });
    },
    async dueJobs(now, limit) {
      return [...jobs.values()]
        .filter((j) => j.next_attempt_at <= now.toISOString())
        .slice(0, limit)
        .map(copy);
    },
    async listJobs(owner_id) {
      return [...jobs.values()]
        .filter((j) => j.owner_id === owner_id)
        .map(copy);
    },
    async settleJob(job, next) {
      if (jobs.get(job.id)?.revision !== job.revision) return;
      if (next) jobs.set(job.id, { ...next });
      else jobs.delete(job.id);
    },
    async removeJobs(owner_id) {
      return removeWhere(jobs, (j) => j.owner_id === owner_id);
    },
  };
}

export function createInMemoryCalendarSuggestionStore(): CalendarSuggestionStore {
  const store = new Map<string, CalendarSuggestion>();
  const mine = (owner_id: string) =>
    [...store.values()]
      .filter(
        (s) => s.owner_id === owner_id && Date.parse(s.expires_at) > Date.now(),
      )
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
      .map((s) => ({ ...s }));
  return {
    async get(owner_id, id) {
      return mine(owner_id).find((s) => s.id === id) ?? null;
    },
    async getMany(owner_id, ids) {
      return mine(owner_id).filter((s) => ids.includes(s.id));
    },
    async put(suggestions) {
      for (const s of suggestions) {
        assertFirestoreStorable(s);
        store.set(s.id, { ...s });
      }
    },
    async remove(owner_id, ids) {
      removeWhere(store, (s) => s.owner_id === owner_id && ids.includes(s.id));
    },
    async listInWindow(owner_id, from, to) {
      return mine(owner_id).filter(
        (s) => s.starts_at >= from && s.starts_at < to,
      );
    },
    async listAllForOwner(owner_id) {
      return mine(owner_id);
    },
    async countFrom(owner_id, from) {
      return mine(owner_id).filter((s) => s.starts_at >= from).length;
    },
    async removeSeries(owner_id, series_id) {
      return removeWhere(
        store,
        (s) => s.owner_id === owner_id && s.series_id === series_id,
      );
    },
    async removeAllForOwner(owner_id) {
      return removeWhere(store, (s) => s.owner_id === owner_id);
    },
  };
}

export function createInMemoryReminderStore(): ReminderStore {
  const reminders = new Map<string, Reminder>();
  const copy = <T>(value: T): T => structuredClone(value);
  const mine = (owner_id: string) =>
    [...reminders.values()]
      .filter((r) => r.owner_id === owner_id)
      .sort(
        (a, b) =>
          a.due_sort.localeCompare(b.due_sort) || a.id.localeCompare(b.id),
      );
  const owned = (id: string, owner_id: string) => {
    const r = reminders.get(id);
    return r && r.owner_id === owner_id ? r : null;
  };
  const dropWhere = (match: (r: Reminder) => boolean) => {
    let count = 0;
    for (const [id, r] of reminders) {
      if (match(r)) {
        reminders.delete(id);
        count++;
      }
    }
    return count;
  };
  return {
    async create(reminder) {
      if (reminders.has(reminder.id)) throw new Error('already exists');
      reminders.set(reminder.id, copy(reminder));
    },
    async get(owner_id, id) {
      const r = owned(id, owner_id);
      return r ? copy(r) : null;
    },
    async listOpen(owner_id) {
      return mine(owner_id)
        .filter((r) => r.status === 'open')
        .map(copy);
    },
    async listInWindow(owner_id, from, to) {
      return mine(owner_id)
        .filter((r) => r.due_sort >= from && r.due_sort < to)
        .map(copy);
    },
    async listForApplication(owner_id, application_id) {
      return mine(owner_id)
        .filter((r) => r.application_id === application_id)
        .map(copy);
    },
    async listAllForOwner(owner_id) {
      return mine(owner_id).map(copy);
    },
    async countOpen(owner_id) {
      return mine(owner_id).filter((r) => r.status === 'open').length;
    },
    async update(owner_id, id, fn) {
      const current = owned(id, owner_id);
      if (!current) return null;
      const next = fn(copy(current));
      if (next === 'unchanged') return copy(current);
      reminders.set(id, copy(next));
      return copy(next);
    },
    async remove(owner_id, id) {
      if (!owned(id, owner_id)) return false;
      reminders.delete(id);
      return true;
    },
    async removeForApplication(owner_id, application_id) {
      return dropWhere(
        (r) => r.owner_id === owner_id && r.application_id === application_id,
      );
    },
    async removeAllForOwner(owner_id) {
      return dropWhere((r) => r.owner_id === owner_id);
    },
  };
}

export function createInMemoryAssessmentResultStore(): AssessmentResultStore {
  const store = new Map<string, AssessmentResult>();
  const id = (ownerId: string, topicKey: string) =>
    `${ownerId}\u0000${topicKey}`;
  const owned = (ownerId: string) =>
    [...store.values()]
      .filter((r) => r.owner_id === ownerId)
      .map((r) => structuredClone(r));
  return {
    async get(ownerId, topicKey) {
      const found = store.get(id(ownerId, topicKey));
      return found ? structuredClone(found) : null;
    },
    async listByOwner(ownerId) {
      return owned(ownerId);
    },
    async listPublic(ownerId) {
      return owned(ownerId).filter((r) => r.public);
    },
    async update(ownerId, topicKey, next) {
      const current = store.get(id(ownerId, topicKey)) ?? null;
      const updated = next(current ? structuredClone(current) : null);
      assertFirestoreStorable(updated);
      store.set(id(ownerId, topicKey), structuredClone(updated));
      return structuredClone(updated);
    },
    async setPublic(ownerId, topicKey, isPublic) {
      const found = store.get(id(ownerId, topicKey));
      if (!found) return null;
      const updated = { ...found, public: isPublic };
      store.set(id(ownerId, topicKey), updated);
      return structuredClone(updated);
    },
    async remove(ownerId, topicKey) {
      return store.delete(id(ownerId, topicKey));
    },
    async removeAllForOwner(ownerId) {
      return removeWhere(store, (r) => r.owner_id === ownerId);
    },
  };
}

/** The referral collections, held where the payment state can write them too. */
export interface InMemoryReferralData {
  codes: Map<string, ReferralCode>;
  referrals: Map<string, Referral>;
  commissions: Map<string, Commission>;
}

export function newReferralData(): InMemoryReferralData {
  return { codes: new Map(), referrals: new Map(), commissions: new Map() };
}

/**
 * In-memory `ReferralStore`, with the Firestore adapter's rules: a code is
 * created only when it does not exist, and a claim checks and writes in one
 * step (nothing awaits in between, which is what makes it atomic here).
 */
export function createInMemoryReferralStore(
  data: InMemoryReferralData = newReferralData(),
): ReferralStore & { data: InMemoryReferralData } {
  const clone = <T>(value: T): T => structuredClone(value);
  return {
    data,
    async liveCode(owner_id, now) {
      const live = [...data.codes.values()]
        .filter((c) => c.owner_id === owner_id && codeIsLive(c, now))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return live[0] ? clone(live[0]) : null;
    },
    async getCode(code) {
      const found = data.codes.get(code);
      return found ? clone(found) : null;
    },
    async createCode(code) {
      if (data.codes.has(code.code)) return false;
      data.codes.set(code.code, clone(code));
      return true;
    },
    async claim({ referred_id, code, has_subscription, now }) {
      const found = data.codes.get(code) ?? null;
      const reason = claimRefusal({
        code: found,
        referred_id,
        existing: data.referrals.get(referred_id) ?? null,
        has_subscription,
        now,
      });
      if (reason) return { ok: false, reason };
      const held = found as ReferralCode;
      const referral: Referral = {
        referred_id,
        referrer_id: held.owner_id,
        code: held.code,
        claimed_at: now.toISOString(),
      };
      data.referrals.set(referred_id, referral);
      data.codes.set(held.code, { ...held, uses: held.uses + 1 });
      return { ok: true, referral: clone(referral) };
    },
    async get(referred_id) {
      const found = data.referrals.get(referred_id);
      return found ? clone(found) : null;
    },
    async listByReferrer(referrer_id) {
      return [...data.referrals.values()]
        .filter((r) => r.referrer_id === referrer_id)
        .map(clone);
    },
    async listCommissions(referrer_id) {
      return [...data.commissions.values()]
        .filter((c) => c.referrer_id === referrer_id)
        .map(clone);
    },
    async removeCodes(owner_id) {
      let removed = 0;
      for (const [key, code] of data.codes) {
        if (code.owner_id !== owner_id) continue;
        data.codes.delete(key);
        removed += 1;
      }
      return removed;
    },
    async removeReferral(referred_id) {
      return data.referrals.delete(referred_id) ? 1 : 0;
    },
  };
}

/**
 * In-memory `CouponStore` over the given subscription store. The coupon is
 * read and spent with no await in between, so one code cannot be redeemed twice.
 */
export function createInMemoryCouponStore(
  subscriptions: SubscriptionStore,
): CouponStore {
  const coupons = new Map<string, Coupon>();
  return {
    async create(code, coupon) {
      if (coupons.has(code)) return false;
      coupons.set(code, { ...coupon });
      return true;
    },
    async redeem({ code, uid, now }) {
      const subscription = await subscriptions.get(uid);
      const result = redeemCoupon({
        coupon: coupons.get(code) ?? null,
        uid,
        subscription,
        now,
      });
      if (!result.ok) return result;
      if (result.writes) {
        coupons.set(code, result.writes.coupon);
        await subscriptions.upsert(result.writes.subscription);
      }
      return { ok: true };
    },
    async removeRedeemedBy(uid) {
      let removed = 0;
      for (const [code, coupon] of coupons) {
        if (coupon.redeemed_by !== uid) continue;
        coupons.delete(code);
        removed += 1;
      }
      return removed;
    },
  };
}
