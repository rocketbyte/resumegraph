import {
  ERASABLE_STORES,
  FINAL_PASS_DELAY_MINUTES,
  FINANCIAL_RECORD_RETENTION_YEARS,
  legalHoldExpiry,
  type AccountDeletionResponse,
  type DeletionLedger,
  type DeletionRecord,
  type ErasableStore,
  type FinancialRecordHold,
  type IdentityDirectory,
} from '@resumegraph/core';
import type { ReportFailure } from '../failures.js';

/** Every store the identity directory does not own — it is removed last, separately. */
export type ContentStore = Exclude<ErasableStore, 'auth'>;

/** Erase one store's data for an account; yields how many records or objects. */
export type Eraser = (uid: string) => Promise<number>;

/**
 * One eraser per store the data inventory marks `erase`. A `Record`, so adding
 * an erasable store to the inventory without saying how to erase it does not
 * compile.
 */
export type Erasers = Record<ContentStore, Eraser>;

export interface AccountDeletionDeps {
  ledger: DeletionLedger;
  identity: IdentityDirectory;
  erasers: Erasers;
  financialHold: FinancialRecordHold;
  /** Stop a live subscription at the provider. Throws when it cannot. */
  cancelSubscription: (uid: string) => Promise<void>;
  reportFailure: ReportFailure;
  now?: () => Date;
}

export interface AccountDeletion {
  /** Begin, or continue, the deletion of `uid`. */
  request(uid: string): Promise<AccountDeletionResponse>;
  /** Work on every deletion that is due. Yields how many it worked on. */
  sweep(limit?: number): Promise<number>;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const MAX_BACKOFF = 24 * HOUR;

/** 1 h, 2 h, 4 h … capped at a day: a provider outage is waited out, not hammered. */
function backoff(attempts: number): number {
  return Math.min(HOUR * 2 ** Math.max(0, attempts - 1), MAX_BACKOFF);
}

const CONTENT_STORES = ERASABLE_STORES.filter(
  (store): store is ContentStore => store !== 'auth',
);

/**
 * Account deletion (`account-deletion`, #28).
 *
 * The first pass suspends the identity, cancels billing, erases every store,
 * stamps the legal hold on what must be kept, and removes the identity. The
 * final pass, once every token issued before that has expired, erases again —
 * whatever a stale tab wrote in the meantime — and only then is the deletion
 * complete. Every step is idempotent, so a failure anywhere is retried from the
 * start of its pass by the sweep.
 */
export function makeAccountDeletion(
  deps: AccountDeletionDeps,
): AccountDeletion {
  const now = deps.now ?? (() => new Date());

  async function eraseAll(record: DeletionRecord): Promise<DeletionRecord> {
    const erased = { ...record.erased };
    for (const store of CONTENT_STORES) {
      const count = await deps.erasers[store](record.uid).catch(
        (error: unknown) => {
          throw new StepFailed(`erase:${store}`, error);
        },
      );
      erased[store] = (erased[store] ?? 0) + count;
    }
    await deps.financialHold
      .hold(
        record.uid,
        legalHoldExpiry(now(), FINANCIAL_RECORD_RETENTION_YEARS),
      )
      .catch((error: unknown) => {
        throw new StepFailed('legal_hold', error);
      });
    return { ...record, erased };
  }

  async function firstPass(record: DeletionRecord): Promise<DeletionRecord> {
    await step('suspend', () => deps.identity.suspend(record.uid));
    await step('cancel_subscription', () =>
      deps.cancelSubscription(record.uid),
    );
    const erased = await eraseAll(record);
    await step('identity', () => deps.identity.remove(record.uid));
    const at = now();
    return {
      ...erased,
      status: 'final_pass',
      identity_removed_at: at.toISOString(),
      due_at: new Date(
        at.getTime() + FINAL_PASS_DELAY_MINUTES * MINUTE,
      ).toISOString(),
      attempts: 0,
      failed_step: undefined,
    };
  }

  async function finalPass(record: DeletionRecord): Promise<DeletionRecord> {
    const erased = await eraseAll(record);
    return {
      ...erased,
      status: 'completed',
      completed_at: now().toISOString(),
      due_at: undefined,
      attempts: 0,
      failed_step: undefined,
    };
  }

  /** Run one pass and record the outcome; a failure is reported and rescheduled. */
  async function advance(
    record: DeletionRecord,
  ): Promise<{ record: DeletionRecord; reference?: string }> {
    try {
      const next =
        record.status === 'pending'
          ? await firstPass(record)
          : await finalPass(record);
      await deps.ledger.save(strip(next));
      return { record: next };
    } catch (error) {
      const failed = error instanceof StepFailed ? error : null;
      const attempts = record.attempts + 1;
      const reference = await deps.reportFailure(failed?.cause ?? error, {
        process: 'account.delete',
        step: failed?.step ?? record.status,
        ownerId: record.uid,
        retry: 'server',
      });
      const next: DeletionRecord = {
        ...record,
        attempts,
        failed_step: failed?.step ?? record.status,
        due_at: new Date(now().getTime() + backoff(attempts)).toISOString(),
      };
      await deps.ledger.save(strip(next));
      return { record: next, reference };
    }
  }

  return {
    async request(uid) {
      const record = await deps.ledger.begin(uid, now());
      if (record.status !== 'pending') return { status: 'erased' };
      const { record: after, reference } = await advance(record);
      return after.status === 'pending'
        ? { status: 'scheduled', ...(reference && { reference }) }
        : { status: 'erased' };
    },

    async sweep(limit = 50) {
      const due = await deps.ledger.due(now(), limit);
      for (const record of due) await advance(record);
      return due.length;
    },
  };
}

/** A failed step, carrying its name so the report and the ledger say where. */
class StepFailed extends Error {
  constructor(
    readonly step: string,
    override readonly cause: unknown,
  ) {
    super(`account deletion failed at ${step}`);
  }
}

async function step(name: string, run: () => Promise<void>): Promise<void> {
  try {
    await run();
  } catch (error) {
    throw new StepFailed(name, error);
  }
}

/** Drop keys set to `undefined`, so the stored record has no ghost fields. */
function strip(record: DeletionRecord): DeletionRecord {
  return Object.fromEntries(
    Object.entries(record).filter(([, v]) => v !== undefined),
  ) as DeletionRecord;
}
