import { Hono } from 'hono';
import {
  GUEST_LIMITS,
  GUEST_SIGN_IN_PROVIDER,
  GuestClaimRequestSchema,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import { invalidRequest, readBody } from './http.js';

/** What a verified guest token says about itself. */
export interface VerifiedToken {
  uid: string;
  sign_in_provider?: string;
  /** Issued at, epoch seconds. */
  iat: number;
}

/** Verifies an ID token, revocation included; throws when it is not valid. */
export type TokenVerifier = (token: string) => Promise<VerifiedToken>;

/**
 * `POST /guest/claim` (`guest-try-before-signup`, #117).
 *
 * A guest tried to sign up with an email or Google account that already has an
 * account, and signed in to it instead. This moves the guest's documents into
 * that account and deletes the guest.
 *
 * Proof of possession on both sides: the bearer token is the account (and the
 * guest gate has already refused an anonymous one — a guest cannot claim into
 * a guest); the body carries the guest's own ID token, verified here with
 * revocation, required to be anonymous, recent, and a different uid. The
 * DESTINATION is always the caller, so a stolen guest token lets nobody take
 * more than that token could already read.
 *
 * Documents move; usage counters, grants and credits never do — creating
 * guests must not be a way to mint allowance. Idempotent: once the guest is
 * deleted its token is revoked, so a replay is refused before it moves
 * anything, and the guest's documents are already gone or moved.
 */
export function guestRoutes(deps: RunsDeps): Hono {
  const r = new Hono();

  r.post('/guest/claim', async (c) => {
    const caller = await deps.identity(c);
    const parsed = await readBody(c, GuestClaimRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    let guest: VerifiedToken;
    try {
      guest = await deps.verifyGuestToken(parsed.data.guest_token);
    } catch {
      return c.json({ error: 'invalid_guest_token' }, 400);
    }
    const ageSeconds = Math.floor(Date.now() / 1000) - guest.iat;
    if (
      guest.sign_in_provider !== GUEST_SIGN_IN_PROVIDER ||
      guest.uid === caller.uid ||
      ageSeconds > GUEST_LIMITS.claim_token_max_age_seconds
    ) {
      return c.json({ error: 'invalid_guest_token' }, 400);
    }

    try {
      const runs = await deps.runStore.listByOwner(guest.uid);
      let moved = 0;
      for (const run of runs.slice(0, GUEST_LIMITS.claim_documents)) {
        if (
          await deps.runStore.reassignOwner(run.run_id, guest.uid, caller.uid)
        ) {
          moved += 1;
        }
      }
      // Erases what is left — counters, the uploaded original, the session
      // record — and revokes the guest's tokens.
      await deps.accountDeletion.request(guest.uid);
      return c.json({ moved });
    } catch (error) {
      const reference = await deps.reportFailure(error, {
        process: 'guest.claim',
        ownerId: caller.uid,
        retry: 'resend',
      });
      return c.json(
        { error: 'claim_failed', ...(reference && { reference }) },
        500,
      );
    }
  });

  return r;
}
