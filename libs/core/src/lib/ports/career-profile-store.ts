import type { CareerProfile } from '../career-profile.js';

/**
 * The outcome of a write.
 *
 * A conflict is a **value, not an exception**, because a stale write is an
 * expected outcome of normal use — the owner edits the record in one tab while
 * ingestion folds a document into it in the background — and expected outcomes
 * should not arrive through the error channel.
 */
export type CareerProfileWrite =
  | { ok: true; profile: CareerProfile }
  | { ok: false; reason: 'conflict'; current: CareerProfile };

/**
 * Persistence for the **career profile** — the candidate's accumulated career
 * record (`career-profile-core`, #39).
 *
 * NOT {@link ProfileStore}, which persists the *account* profile (uid, email,
 * display names) introduced by `auth-accounts` (#7). Both are reachable from the
 * same composition root, so neither name is abbreviated and the two interfaces
 * share no member shape — passing one where the other is expected does not
 * compile.
 *
 * Every operation is **owner-scoped by construction**: the account is a required
 * argument and there is no operation that returns a record for an unspecified
 * owner or for more than one. There is deliberately no `list`.
 */
export interface CareerProfileStore {
  /** The owner's record, or null when they have never built one. */
  get(owner_id: string): Promise<CareerProfile | null>;

  /**
   * Write the record, replacing it wholesale.
   *
   * `base_version` is the version the caller read; `0` means "I believe there is
   * no record". The store advances `version` itself — a caller cannot set it —
   * and refuses when `base_version` is not current, so a write can never land on
   * top of one it did not see.
   */
  put(
    profile: Omit<CareerProfile, 'version' | 'created_at' | 'updated_at'>,
    base_version: number,
  ): Promise<CareerProfileWrite>;

  /** Hard-delete the record. Succeeds whether or not one existed. */
  remove(owner_id: string): Promise<void>;
}
