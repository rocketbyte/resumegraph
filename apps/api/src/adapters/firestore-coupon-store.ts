import { createHash } from 'node:crypto';
import {
  CouponSchema,
  redeemCoupon,
  type CouponStore,
  type Subscription,
} from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { deleteMatching } from './firestore-erase.js';

const COUPONS = 'coupons';
const SUBSCRIPTIONS = 'subscriptions';

/** Firestore's ALREADY_EXISTS, raised by `create()` on an existing document. */
const ALREADY_EXISTS = 6;

const idOf = (code: string) => createHash('sha256').update(code).digest('hex');

/**
 * `CouponStore` over Firestore (#164): `coupons/{sha256(code)}`, so reading the
 * collection never yields a usable code. Redemption spends the coupon and
 * writes `subscriptions/{uid}` in one transaction.
 */
export function createFirestoreCouponStore(): CouponStore {
  const db = () => getDb();

  return {
    async create(code, coupon) {
      try {
        await db().collection(COUPONS).doc(idOf(code)).create(coupon);
        return true;
      } catch (error) {
        if ((error as { code?: number }).code === ALREADY_EXISTS) return false;
        throw error;
      }
    },

    async redeem({ code, uid, now }) {
      const couponRef = db().collection(COUPONS).doc(idOf(code));
      const subscriptionRef = db().collection(SUBSCRIPTIONS).doc(uid);
      return db().runTransaction(async (tx) => {
        const [couponSnap, subscriptionSnap] = await Promise.all([
          tx.get(couponRef),
          tx.get(subscriptionRef),
        ]);
        const result = redeemCoupon({
          coupon: couponSnap.exists
            ? CouponSchema.parse(couponSnap.data())
            : null,
          uid,
          subscription: subscriptionSnap.exists
            ? (subscriptionSnap.data() as Subscription)
            : null,
          now,
        });
        if (!result.ok) return result;
        if (result.writes) {
          tx.set(couponRef, result.writes.coupon);
          tx.set(subscriptionRef, result.writes.subscription);
        }
        return { ok: true as const };
      });
    },

    removeRedeemedBy: (uid) =>
      deleteMatching(db().collection(COUPONS).where('redeemed_by', '==', uid)),
  };
}
