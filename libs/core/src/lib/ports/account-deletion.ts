import type { DeletionRecord } from '../account-deletion.js';
import type { LegalHoldStore } from '../retention.js';

/**
 * The sign-in identity, as account deletion needs it (`pii-retention-deletion`,
 * #28). Both operations resolve when the identity is already gone, so a
 * deletion that is retried after the identity was removed still completes.
 */
export interface IdentityDirectory {
  /** Revoke every session and disable sign-in, so nothing new is written while erasing. */
  suspend(uid: string): Promise<void>;
  /** Delete the identity. The last step of a deletion. */
  remove(uid: string): Promise<void>;
  /**
   * Whether the identity is still a guest — an anonymous account with no
   * credential linked. False once it is linked, and false when it is gone, so
   * the guest sweep can never erase an account that has signed up.
   */
  isAnonymous(uid: string): Promise<boolean>;
}

/**
 * Progress of account deletions (`account_deletions/{uid}`). Holds ids,
 * timestamps and counts — never content — and is the receipt that outlives the
 * account.
 */
export interface DeletionLedger {
  get(uid: string): Promise<DeletionRecord | null>;
  /** The deletion already under way for `uid`, or a new `pending` one. Atomic. */
  begin(uid: string, now: Date): Promise<DeletionRecord>;
  /** Write the record as given; a `completed` one gets its receipt expiry. */
  save(record: DeletionRecord): Promise<void>;
  /** Unfinished deletions due at or before `now`, oldest first. */
  due(now: Date, limit: number): Promise<DeletionRecord[]>;
}

/**
 * Financial records kept after deletion under a legal obligation. `hold`
 * stamps each of the account's records with the time the platform may delete
 * it, and reports how many it stamped per store.
 */
export interface FinancialRecordHold {
  hold(uid: string, until: Date): Promise<Record<LegalHoldStore, number>>;
}
