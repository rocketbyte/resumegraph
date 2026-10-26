import {
  UnauthorizedError,
  type ShareStatus,
  type ShareSummary,
  type ShareVisibility,
} from '@resumegraph/core';
import { BASE, authHeaders, getJson, putJson } from './http.js';

/**
 * Sharing a resume as a link (#142). Its own client, like translation: only the
 * preview and the library's cards use it.
 */
export interface ShareClient {
  /** The run's link, or null when it is not shared. */
  getShare(runId: string): Promise<ShareStatus | null>;
  /** Create the link, or replace its copy with the resume as it is now. */
  share(runId: string, visibility: ShareVisibility): Promise<ShareStatus>;
  stopSharing(runId: string): Promise<void>;
  /** Every shared run with its count, for the document cards. */
  listShares(): Promise<ShareSummary[]>;
}

export function createShareClient(): ShareClient {
  return {
    getShare: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}/share`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as ShareStatus;
    },
    share: (runId, visibility) =>
      putJson<ShareStatus>(`/runs/${runId}/share`, { visibility }),
    stopSharing: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}/share`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
    },
    listShares: async () =>
      (await getJson<{ shares: ShareSummary[] }>('/shares')).shares,
  };
}

/** Where a link opens: the app's own origin, which serves the share page. */
export function shareUrl(linkId: string): string {
  return `${window.location.origin}/r/${linkId}`;
}

/**
 * Marks this browser as the owner's for a link, so the share page does not
 * count the owner's own visits. Same origin as the share page; best effort.
 */
export function markOwnLink(linkId: string): void {
  try {
    localStorage.setItem(`rg.share.own.${linkId}`, '1');
  } catch {
    /* storage blocked: the visit may count, which is the honest failure */
  }
}
