import {
  UnauthorizedError,
  type CareerProfile,
  type AddSourceRequest,
  type ApplyMergeRequest,
  type MergeProposal,
  type PutCareerProfileRequest,
} from '@resumegraph/core';
import {
  BASE,
  WORK,
  authHeaders,
  isBusy,
  jsonRequest,
  retryAfterS,
} from './http.js';

/**
 * The candidate's career record (`career-profile-core`, #39).
 *
 * Two responses are VALUES here rather than errors, because both are ordinary
 * states of a record that more than one surface writes:
 *
 * - **404 → `null`.** A candidate who has never built a record is the normal
 *   first-run case, and the Career profile screen has to tell it from a record
 *   that exists and says nothing.
 * - **409 → a conflict result.** The record moved on between the read and the
 *   write. The caller re-reads and decides; it is not a failure to report.
 */
export type CareerProfileWriteResult =
  | { ok: true; profile: CareerProfile }
  | { ok: false; reason: 'conflict'; currentVersion: number };

/**
 * Adding a source can be refused for a reason the candidate can act on.
 *
 * `created` is the FIRST source: with no record there is nothing to merge
 * against, so the resume becomes the record outright and there is no proposal to
 * review. Distinguished from `proposal` rather than collapsed into it, because
 * the two mean different things on screen — one is "here is your career profile",
 * the other is "here is what would change".
 */
export type AddSourceResult =
  | { ok: true; proposal: MergeProposal }
  | { ok: true; created: CareerProfile }
  | { ok: false; reason: 'quota_exceeded' | 'no_career_profile' | 'failed' }
  /** A safety limit, not the allowance: it lifts by itself. */
  | { ok: false; reason: 'rate_limited'; retryAfterS?: number };

export interface CareerProfileClient {
  /** The caller's record, or null when they have never built one. */
  getCareerProfile(): Promise<CareerProfile | null>;
  putCareerProfile(
    req: PutCareerProfileRequest,
  ): Promise<CareerProfileWriteResult>;
  /** Hard-deletes the record. The account, its runs and its documents remain. */
  deleteCareerProfile(): Promise<void>;

  /**
   * Fold a document or a previous resume into the record (#41).
   *
   * Returns a **proposal**, not a result: the record is unchanged until the
   * candidate applies it. Metered against the career-record allowance.
   */
  addSource(input: AddSourceRequest): Promise<AddSourceResult>;
  applyMerge(mergeId: string, req: ApplyMergeRequest): Promise<CareerProfile>;
  discardMerge(mergeId: string): Promise<void>;
}

export function createCareerProfileClient(): CareerProfileClient {
  return {
    getCareerProfile: async () => {
      const res = await fetch(`${BASE}/career-profile`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as CareerProfile;
    },

    putCareerProfile: async (req) => {
      const res = await fetch(`${BASE}/career-profile`, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(req),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 409) {
        const body = (await res.json()) as { current_version: number };
        return {
          ok: false,
          reason: 'conflict',
          currentVersion: body.current_version,
        };
      }
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return { ok: true, profile: (await res.json()) as CareerProfile };
    },

    deleteCareerProfile: async () => {
      const res = await fetch(`${BASE}/career-profile`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
    },

    addSource: async (input) => {
      const res = await fetch(`${WORK}/career-profile/sources`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(input),
      });
      if (res.status === 401) throw new UnauthorizedError();
      // Each is a state the screen has something specific to say about, so
      // none arrives as a generic failure.
      if (res.status === 402) return { ok: false, reason: 'quota_exceeded' };
      if (res.status === 409) return { ok: false, reason: 'no_career_profile' };
      if (res.status === 429 && !(await isBusy(res))) {
        return {
          ok: false,
          reason: 'rate_limited',
          retryAfterS: retryAfterS(res),
        };
      }
      if (!res.ok) return { ok: false, reason: 'failed' };
      // 201 is the first source: the record was created, not proposed.
      if (res.status === 201) {
        return { ok: true, created: (await res.json()) as CareerProfile };
      }
      return { ok: true, proposal: (await res.json()) as MergeProposal };
    },

    applyMerge: (mergeId, req) =>
      jsonRequest<CareerProfile>(
        `/career-profile/merges/${mergeId}/apply`,
        req,
      ),

    discardMerge: async (mergeId) => {
      const res = await fetch(`${BASE}/career-profile/merges/${mergeId}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
    },
  };
}
