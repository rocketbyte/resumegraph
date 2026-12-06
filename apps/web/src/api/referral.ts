import {
  UnauthorizedError,
  type ReferralCode,
  type ReferralInvite,
  type ReferralOverview,
  type ReferralPreview,
} from '@resumegraph/core';
import { BASE, TooManyAttemptsError, authHeaders, getJson } from './http.js';

/**
 * A code that could not be claimed (#160), with the server's reason:
 * `invalid_code`, `unknown_code`, `code_expired`, `own_code`,
 * `already_referred` or `has_subscription`.
 */
export class ReferralClaimError extends Error {
  constructor(readonly code: string) {
    super(`referral claim refused: ${code}`);
    this.name = 'ReferralClaimError';
  }
}

/** The referral program (#160): the overview, making a code, entering one. */
export interface ReferralClient {
  overview(): Promise<ReferralOverview>;
  /** The caller's live code, or a new one when they have none. */
  createCode(): Promise<ReferralCode>;
  /** Enters a code; resolves with the discount it gave. */
  claim(code: string): Promise<{ invited: ReferralInvite | null }>;
  /**
   * What an invite link shows — public, so it works signed out. Null when no
   * such code exists.
   */
  preview(code: string): Promise<ReferralPreview | null>;
}

async function post(path: string, body?: unknown): Promise<Response> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body ?? {}),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 429) throw new TooManyAttemptsError();
  return res;
}

export function createReferralClient(): ReferralClient {
  return {
    overview: () => getJson<ReferralOverview>('/referral'),
    createCode: async () => {
      const res = await post('/referral/code');
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as ReferralCode;
    },
    claim: async (code) => {
      const res = await post('/referral/claim', { code });
      if ([400, 404, 409, 410].includes(res.status)) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new ReferralClaimError(body?.error ?? 'invalid_code');
      }
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as { invited: ReferralInvite | null };
    },
    preview: async (code) => {
      // No sign-in and no App Check: `/public/` is open, bounded per address.
      const res = await fetch(
        `${BASE}/public/referral/${encodeURIComponent(code)}`,
      );
      if (res.status === 404) return null;
      if (res.status === 429) throw new TooManyAttemptsError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as ReferralPreview;
    },
  };
}
