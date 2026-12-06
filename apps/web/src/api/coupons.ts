import { UnauthorizedError } from '@resumegraph/core';
import { BASE, TooManyAttemptsError, authHeaders } from './http.js';

/**
 * A coupon that could not be redeemed (#164): `invalid_code`, `unknown_coupon`,
 * `coupon_used` or `has_subscription`.
 */
export class CouponRedeemError extends Error {
  constructor(readonly code: string) {
    super(`coupon refused: ${code}`);
    this.name = 'CouponRedeemError';
  }
}

export interface CouponClient {
  /** Redeems `code`; the account's plan changes on success. */
  redeem(code: string): Promise<void>;
}

export function createCouponClient(): CouponClient {
  return {
    async redeem(code) {
      const res = await fetch(`${BASE}/coupons/redeem`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ code }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 429) throw new TooManyAttemptsError();
      if ([400, 404, 409].includes(res.status)) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new CouponRedeemError(body?.error ?? 'invalid_code');
      }
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
    },
  };
}
