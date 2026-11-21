import { FieldValue } from 'firebase-admin/firestore';
import {
  claimRefusal,
  codeIsLive,
  CommissionSchema,
  ReferralCodeSchema,
  ReferralSchema,
  type Referral,
  type ReferralStore,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const CODES = 'referral_codes';
const REFERRALS = 'referrals';
const COMMISSIONS = 'commissions';

/** Firestore's ALREADY_EXISTS, raised by `create()` on an existing document. */
const ALREADY_EXISTS = 6;

/**
 * `ReferralStore` over Firestore (#160).
 *
 * - `referral_codes/{code}`: keyed by the code, so `create()` is the uniqueness
 *   check and a lookup is one document read.
 * - `referrals/{referred_id}`: one per account, which is what makes a referrer
 *   permanent.
 * - `commissions/{purchase_id}`: written by the payment transaction only; read
 *   here.
 *
 * Every query is a single equality, so no composite index is needed; the few
 * records a member holds are sorted in memory.
 */
export function createFirestoreReferralStore(): ReferralStore {
  const db = () => getDb();

  return {
    async liveCode(owner_id, now) {
      const snap = await db()
        .collection(CODES)
        .where('owner_id', '==', owner_id)
        .get();
      const live = snap.docs
        .map((d) => ReferralCodeSchema.parse(d.data()))
        .filter((c) => codeIsLive(c, now))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return live[0] ?? null;
    },

    async createCode(code) {
      try {
        await db().collection(CODES).doc(code.code).create(code);
        return true;
      } catch (error) {
        if ((error as { code?: number }).code === ALREADY_EXISTS) return false;
        throw error;
      }
    },

    /*
     * One transaction: the code, the existing referral, the rule, then the
     * referral and the use count. Two people claiming at once both count; one
     * person claiming twice finds their own referral and is refused.
     */
    async claim({ referred_id, code, has_subscription, now }) {
      const codeRef = db().collection(CODES).doc(code);
      const referralRef = db().collection(REFERRALS).doc(referred_id);
      return db().runTransaction(async (tx) => {
        const [codeSnap, referralSnap] = await Promise.all([
          tx.get(codeRef),
          tx.get(referralRef),
        ]);
        const found = codeSnap.exists
          ? ReferralCodeSchema.parse(codeSnap.data())
          : null;
        const reason = claimRefusal({
          code: found,
          referred_id,
          existing: referralSnap.exists
            ? ReferralSchema.parse(referralSnap.data())
            : null,
          has_subscription,
          now,
        });
        if (reason || !found) {
          return { ok: false as const, reason: reason ?? 'unknown_code' };
        }
        const referral: Referral = {
          referred_id,
          referrer_id: found.owner_id,
          code: found.code,
          claimed_at: now.toISOString(),
        };
        tx.create(referralRef, referral);
        tx.update(codeRef, { uses: FieldValue.increment(1) });
        return { ok: true as const, referral };
      });
    },

    async getCode(code) {
      const snap = await db().collection(CODES).doc(code).get();
      return snap.exists ? ReferralCodeSchema.parse(snap.data()) : null;
    },

    async get(referred_id) {
      const snap = await db().collection(REFERRALS).doc(referred_id).get();
      return snap.exists ? ReferralSchema.parse(snap.data()) : null;
    },

    async listByReferrer(referrer_id) {
      const snap = await db()
        .collection(REFERRALS)
        .where('referrer_id', '==', referrer_id)
        .get();
      return snap.docs.map((d) => ReferralSchema.parse(d.data()));
    },

    async listCommissions(referrer_id) {
      const snap = await db()
        .collection(COMMISSIONS)
        .where('referrer_id', '==', referrer_id)
        .get();
      return snap.docs.map((d) => CommissionSchema.parse(d.data()));
    },

    removeCodes(owner_id) {
      return deleteMatching(
        db().collection(CODES).where('owner_id', '==', owner_id),
      );
    },

    async removeReferral(referred_id) {
      const ref = db().collection(REFERRALS).doc(referred_id);
      const snap = await ref.get();
      if (!snap.exists) return 0;
      await ref.delete();
      return 1;
    },
  };
}
