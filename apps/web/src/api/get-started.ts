import type { GetStartedView, UserProfile } from '@resumegraph/core';
import { getJson, jsonRequest } from './http.js';

/** The Get started checklist (#170): its steps, and closing it for good. */
export interface GetStartedClient {
  get(): Promise<GetStartedView>;
  /** Closes it; resolves with the profile that now records when. */
  close(): Promise<UserProfile>;
}

/** The real client backed by `fetch`. */
export function createGetStartedClient(): GetStartedClient {
  return {
    get: () => getJson<GetStartedView>('/me/get-started'),
    close: () => jsonRequest<UserProfile>('/me/get-started/close', {}),
  };
}
