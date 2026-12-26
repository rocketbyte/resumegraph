import {
  UnauthorizedError,
  type PutPresentationRequest,
  type ResumePresentation,
  type RunJobView,
  type RunSummary,
  type RunView,
} from '@resumegraph/core';
import {
  BASE,
  TooManyAttemptsError,
  WORK,
  authHeaders,
  getJson,
  isBusy,
  putJson,
  retryAfterS,
} from './http.js';

/**
 * Reads for the resume library (#17): the owner-scoped list of saved runs and a
 * single run's detail. Separate interface so existing `TailorClient` consumers
 * are unaffected.
 */
export interface ResumeClient {
  listRuns(): Promise<RunSummary[]>;
  getRun(runId: string): Promise<RunView>;
  /**
   * Stores how the owner chose to present a finished run (#29): template plus
   * their own text corrections. Unmetered and LLM-free — it re-presents a resume
   * the run already paid for.
   */
  putPresentation(
    runId: string,
    req: PutPresentationRequest,
  ): Promise<ResumePresentation>;
  /**
   * The resume as a PDF, rendered by the product rather than by the reader's
   * printer driver. Unmetered — it makes no model call.
   *
   * Returns the bytes, not a URL. A signed link would be a bearer credential in
   * a query string, and this response is already authorized by the caller's own
   * token.
   */
  exportPdf(runId: string): Promise<Blob>;
  /**
   * The posting one of the caller's own runs was tailored against — the text as
   * it was submitted, plus each requirement and whether the resume evidences it.
   *
   * A read of its own rather than a field on `getRun`: a posting is unbounded
   * free text, and the preview, the editor and the interview all fetch the run.
   * Unmetered and LLM-free — every part of it is already stored.
   *
   * Rejects with {@link NoPostingError} for a document started from a blank
   * page, which has no posting to show.
   */
  getRunJob(runId: string): Promise<RunJobView>;
  /** Hard-delete one of the caller's own documents, and its cover letters. */
  deleteRun(runId: string): Promise<void>;
  /**
   * Title one of the caller's own documents. Unmetered and LLM-free — naming is
   * typing.
   *
   * An empty name CLEARS it, returning the document to the title its origin
   * implies. Resolves with the name now stored, or `null` when there is none,
   * so a caller can render the result without deciding what it sent meant.
   */
  renameRun(runId: string, name: string): Promise<string | null>;
  /**
   * Archive one of the caller's documents, or restore it. Resolves with when
   * it was archived, or `null` once restored.
   */
  archiveRun(runId: string, archived: boolean): Promise<string | null>;
}

/**
 * There is no posting to show for this document.
 *
 * Its own type rather than a bare 404, because the view that catches it has a
 * sentence to write about it: a document started from a blank page was never
 * tailored against anything, which is not a failure to report.
 */
export class NoPostingError extends Error {
  constructor() {
    super('this document has no job posting');
    this.name = 'NoPostingError';
  }
}

/**
 * Why an export failed, as far as the UI needs to distinguish.
 *
 * `unavailable` and `failed` both mean "try the browser's print instead", which
 * is why they are one shape with a flag rather than two error types: the menu
 * makes one decision from it.
 */
export class ExportError extends Error {
  constructor(
    message: string,
    readonly reason: 'not_entitled' | 'unavailable' | 'failed',
  ) {
    super(message);
    this.name = 'ExportError';
  }
}

/**
 * A document as a file, from the route that renders it.
 *
 * One function for every export, because the failures are the same failures:
 * the plan may not include it, the renderer may be unreachable, and anything
 * else is a failure the caller must not present as a file.
 */
export async function exportedPdf(path: string): Promise<Blob> {
  const res = await fetch(`${WORK}${path}`, {
    method: 'POST',
    headers: await authHeaders(),
  });
  if (res.status === 401) throw new UnauthorizedError();
  /* The account's own limit; a 429 with no error of ours is the platform's. */
  if (res.status === 429 && !(await isBusy(res))) {
    throw new TooManyAttemptsError(retryAfterS(res));
  }
  if (res.status === 403) {
    throw new ExportError(
      'export is not included in this plan',
      'not_entitled',
    );
  }
  if (res.status === 503) {
    throw new ExportError('the renderer is not available', 'unavailable');
  }
  if (!res.ok) throw new ExportError(`export failed (${res.status})`, 'failed');
  return await res.blob();
}

/** The real resume client backed by `fetch`. */
export function createResumeClient(): ResumeClient {
  return {
    listRuns: () => getJson<RunSummary[]>('/runs'),
    getRun: (runId) => getJson<RunView>(`/runs/${runId}`),
    getRunJob: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}/job`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      /*
       * 404 is BOTH "no such run" and "this document has no posting", and the
       * API keeps them indistinguishable on purpose — telling them apart would
       * disclose that somebody else's run exists. The caller only ever asks for
       * a posting it has reason to believe is there, so one error covers both.
       */
      if (res.status === 404) throw new NoPostingError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as RunJobView;
    },
    deleteRun: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`delete failed: ${res.status}`);
    },
    putPresentation: (runId, req) =>
      putJson<ResumePresentation>(`/runs/${runId}/presentation`, req),
    renameRun: async (runId, name) =>
      (await putJson<{ name: string | null }>(`/runs/${runId}/name`, { name }))
        .name,
    archiveRun: async (runId, archived) =>
      (
        await putJson<{ archived_at: string | null }>(
          `/runs/${runId}/archive`,
          { archived },
        )
      ).archived_at,
    exportPdf: (runId) => exportedPdf(`/runs/${runId}/export`),
  };
}
