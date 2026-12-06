import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  CouponRedeemRequestSchema,
  normalizeCouponCode,
  type CouponRefusal,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';
import { invalidRequest, readBody } from './http.js';

const REFUSAL_STATUS: Record<
  CouponRefusal | 'invalid_code',
  ContentfulStatusCode
> = {
  invalid_code: 400,
  unknown_coupon: 404,
  coupon_used: 409,
  has_subscription: 409,
};

/** Redeeming a coupon (#164). Coupons are made only by `create-coupons`. */
export function couponRoutes(deps: ApiDeps): Hono {
  const r = new Hono();

  r.post('/coupons/redeem', async (c) => {
    const uid = await deps.owner(c);
    await deps.rateLimit(uid, 'coupon_redeem');
    const parsed = await readBody(c, CouponRedeemRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    const code = normalizeCouponCode(parsed.data.code);
    if (!code)
      return c.json({ error: 'invalid_code' }, REFUSAL_STATUS.invalid_code);
    const result = await deps.couponStore.redeem({
      code,
      uid,
      now: new Date(),
    });
    if (!result.ok) {
      return c.json({ error: result.reason }, REFUSAL_STATUS[result.reason]);
    }
    return c.json({ redeemed: true });
  });

  return r;
}
