import type {
  ClaimRefusal,
  Commission,
  Referral,
  ReferralCode,
} from '../referral.js';

/**
 * Referral codes, the referral each account claimed, and the commissions they
 * earned (`referral-program`, #160).
 *
 * Commissions are WRITTEN only by the payment transaction (`PaymentState`), in
 * the same atomic write as the purchase that earned them; this port only reads
 * them. A second writer would be a second way for a commission and its
 * purchase to disagree.
 */
export interface ReferralStore {
  /** The owner's newest code that has not expired at `now`, or null. */
  liveCode(owner_id: string, now: Date): Promise<ReferralCode | null>;
  /** The code itself, live or expired, or null when there is no such code. */
  getCode(code: string): Promise<ReferralCode | null>;
  /** Creates the code; false when that code already exists (a collision). */
  createCode(code: ReferralCode): Promise<boolean>;
  /**
   * Claims `code` for `referred_id` atomically: reads the code and any existing
   * referral, applies `claimRefusal`, and on success records the referral and
   * counts the use in one write.
   */
  claim(input: {
    referred_id: string;
    code: string;
    has_subscription: boolean;
    now: Date;
  }): Promise<
    { ok: true; referral: Referral } | { ok: false; reason: ClaimRefusal }
  >;
  /** The referral `referred_id` claimed, or null. */
  get(referred_id: string): Promise<Referral | null>;
  /** Everyone who claimed one of `referrer_id`'s codes. */
  listByReferrer(referrer_id: string): Promise<Referral[]>;
  /** Every commission `referrer_id` has earned. */
  listCommissions(referrer_id: string): Promise<Commission[]>;
  /** Account deletion: the owner's codes. Yields how many. */
  removeCodes(owner_id: string): Promise<number>;
  /** Account deletion: the referral the account claimed. Yields how many. */
  removeReferral(referred_id: string): Promise<number>;
}
