import type { Coupon, CouponRefusal } from '../coupon.js';

/** One-use coupons (#164). Created only by the operator's command. */
export interface CouponStore {
  /** Stores a new coupon under `code`; false when that code already exists. */
  create(code: string, coupon: Coupon): Promise<boolean>;
  /**
   * Applies `redeemCoupon` and writes the spent coupon and the granted
   * subscription atomically.
   */
  redeem(input: {
    code: string;
    uid: string;
    now: Date;
  }): Promise<{ ok: true } | { ok: false; reason: CouponRefusal }>;
  /** Account deletion: the coupons `uid` redeemed. Yields how many. */
  removeRedeemedBy(uid: string): Promise<number>;
}
