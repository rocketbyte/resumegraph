import type { PublicResumeView } from '@resumegraph/core';

/**
 * How the share page reaches the API. Injected so a test fakes the boundary;
 * the real one is a plain `fetch`, with no sign-in and no SDK (#142).
 *
 * Its own module, free of React and the template, so the entry can start the
 * request before the rest of the page has downloaded.
 */
export interface PublicResumeSource {
  /** The shared resume, or null when the link is revoked or unknown. */
  get(linkId: string): Promise<PublicResumeView | null>;
  countView(linkId: string): Promise<void>;
}

const API = import.meta.env.VITE_API_BASE_URL ?? '';

export const fetchPublicResume: PublicResumeSource = {
  async get(linkId) {
    const res = await fetch(
      `${API}/public/resumes/${encodeURIComponent(linkId)}`,
    );
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`request failed: ${res.status}`);
    return (await res.json()) as PublicResumeView;
  },
  async countView(linkId) {
    await fetch(`${API}/public/resumes/${encodeURIComponent(linkId)}/views`, {
      method: 'POST',
    });
  },
};
