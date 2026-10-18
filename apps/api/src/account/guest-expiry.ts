import type { GuestSessionStore, IdentityDirectory } from '@resumegraph/core';
import type { AccountDeletion } from './deletion.js';
import type { ReportFailure, ResolveFailure } from '../failures.js';

export interface GuestExpiryDeps {
  sessions: GuestSessionStore;
  identity: IdentityDirectory;
  accountDeletion: AccountDeletion;
  reportFailure: ReportFailure;
  resolveFailure: ResolveFailure;
  now?: () => Date;
}

export interface GuestExpiry {
  /** Erase every guest whose 7 days are up. Yields how many it worked on. */
  sweep(limit?: number): Promise<number>;
}

/**
 * Guest data expires after 7 days (`guest-try-before-signup`, #117).
 *
 * The identity is asked AT SWEEP TIME whether it is still a guest, rather than
 * trusting a flag anything else wrote: a visitor who signed up a moment ago is
 * an account, and their work is never erased. A guest still anonymous is
 * deleted through account deletion — the same eraser, over the same stores, as
 * any account — which also revokes the guest's tokens.
 *
 * A failure leaves the session record in place, so the next sweep tries again.
 */
export function makeGuestExpiry(deps: GuestExpiryDeps): GuestExpiry {
  const now = deps.now ?? (() => new Date());
  return {
    async sweep(limit = 100) {
      const due = await deps.sessions.expired(now(), limit);
      for (const session of due) {
        try {
          if (await deps.identity.isAnonymous(session.uid)) {
            await deps.accountDeletion.request(session.uid);
          }
          await deps.sessions.remove(session.uid);
          await deps.resolveFailure(session.uid, session.uid, 'guest.expire');
        } catch (error) {
          await deps.reportFailure(error, {
            process: 'guest.expire',
            subjectId: session.uid,
            ownerId: session.uid,
            retry: 'server',
          });
        }
      }
      return due.length;
    },
  };
}
