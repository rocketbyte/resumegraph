import {
  UnauthorizedError,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
  type AccountDeletionResponse,
} from '@resumegraph/core';
import {
  TooManyAttemptsError,
  BASE,
  authHeaders,
  patchJson,
  getJson,
} from './http.js';

/**
 * Account-scoped reads used by the app shell (#16). Kept separate from
 * `TailorClient` so the tailoring flow's consumers are unaffected.
 */
export interface AccountClient {
  getMe(): Promise<UserProfile>;
  /** Saves the caller's display names (#21); resolves with the updated profile. */
  updateMe(input: UpdateProfileRequest): Promise<UserProfile>;
  getUsage(): Promise<UsageView>;
  /**
   * Deletes the account and everything in it (#28). Final. The server refuses
   * a sign-in older than five minutes with {@link ReauthenticationRequiredError}.
   */
  deleteAccount(): Promise<AccountDeletionResponse>;
  /** A copy of everything held about the account (#28), as the file to save. */
  exportData(): Promise<{ blob: Blob; filename: string }>;
}

/** The server wants a fresh sign-in before an irreversible action (`403`). */
export class ReauthenticationRequiredError extends Error {
  constructor() {
    super('reauthentication required');
    this.name = 'ReauthenticationRequiredError';
  }
}

/** The file name the server chose, from `Content-Disposition`. */
function attachmentName(res: Response, fallback: string): string {
  const header = res.headers.get('content-disposition') ?? '';
  return /filename="([^"]+)"/.exec(header)?.[1] ?? fallback;
}

/** The real account client backed by `fetch`. */
export function createAccountClient(): AccountClient {
  return {
    getMe: () => getJson<UserProfile>('/me'),
    updateMe: (input) => patchJson<UserProfile>('/me', input),
    getUsage: () => getJson<UsageView>('/usage'),
    deleteAccount: async () => {
      const res = await fetch(`${BASE}/me`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 403) throw new ReauthenticationRequiredError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as AccountDeletionResponse;
    },
    exportData: async () => {
      const res = await fetch(`${BASE}/me/export`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 429) throw new TooManyAttemptsError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return {
        blob: await res.blob(),
        filename: attachmentName(res, 'resumegraph-data.json'),
      };
    },
  };
}
