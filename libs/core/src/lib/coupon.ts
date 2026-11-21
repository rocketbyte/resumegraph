import { z } from 'zod';
import { formatCode, generateCode, normalizeCode } from './codes.js';
import { MANUAL_PROVIDER, type PlanId } from './plans.js';
import type { Subscription } from './ports/subscription-store.js';
import { holdsLiveSubscription, normalizeReferralCode } from './referral.js';

/**
 * Coupons (`free-forever-coupons`, #164): one-use codes the operator makes from
 * the terminal, each giving one account a complimentary plan with no end.
 */
export const COUPON = {
  /** 32¹² ≈ 10¹⁸ codes, and longer than a referral code so the two never collide. */
  code_length: 12,
  plan: 'pro' satisfies PlanId,
  /** Names the grant on the subscription record; no provider object exists. */
  subscription_id: 'coupon',
} as const;

/** A coupon as stored. Keyed by a hash of its code, which is never kept. */
export const CouponSchema = z.object({
  created_at: z.string(),
  redeemed_by: z.string().optional(),
  redeemed_at: z.string().optional(),
});
export type Coupon = z.infer<typeof CouponSchema>;

export type CouponRefusal =
  'unknown_coupon' | 'coupon_used' | 'has_subscription';

export const CouponRedeemRequestSchema = z
  .object({ code: z.string().min(1).max(32) })
  .strict();

export function generateCouponCode(bytes: Uint8Array): string {
  return generateCode(bytes, COUPON.code_length);
}

export function normalizeCouponCode(input: string): string | null {
  return normalizeCode(input, COUPON.code_length);
}

export const formatCouponCode = formatCode;

/** Which kind of code the checkout field holds, by its length. */
export function parseCheckoutCode(
  input: string,
): { kind: 'coupon' | 'referral'; code: string } | null {
  const coupon = normalizeCouponCode(input);
  if (coupon) return { kind: 'coupon', code: coupon };
  const referral = normalizeReferralCode(input);
  return referral ? { kind: 'referral', code: referral } : null;
}

/**
 * What redeeming `coupon` for `uid` writes, or why it is refused. `writes` is
 * null when this account already redeemed it: a re-submit changes nothing.
 */
export function redeemCoupon(input: {
  coupon: Coupon | null;
  uid: string;
  subscription: Subscription | null;
  now: Date;
}):
  | { ok: true; writes: { coupon: Coupon; subscription: Subscription } | null }
  | { ok: false; reason: CouponRefusal } {
  const { coupon, uid, subscription, now } = input;
  if (!coupon) return { ok: false, reason: 'unknown_coupon' };
  if (coupon.redeemed_by === uid) return { ok: true, writes: null };
  if (coupon.redeemed_at) return { ok: false, reason: 'coupon_used' };
  // A running paid plan would go on being billed by its provider.
  if (holdsLiveSubscription(subscription, now)) {
    return { ok: false, reason: 'has_subscription' };
  }
  const at = now.toISOString();
  return {
    ok: true,
    writes: {
      coupon: { ...coupon, redeemed_by: uid, redeemed_at: at },
      subscription: {
        uid,
        plan: COUPON.plan,
        provider: MANUAL_PROVIDER,
        provider_subscription_id: COUPON.subscription_id,
        status: 'active',
        cancel_at_period_end: false,
        revision: (subscription?.revision ?? 0) + 1,
        updated_at: at,
      },
    },
  };
}
