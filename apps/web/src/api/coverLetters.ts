import {
  UnauthorizedError,
  type CoverLetterSummary,
  type CoverLetterEdit,
  type CoverLetterView,
  type LetterNotes,
} from '@resumegraph/core';
import { parseSse } from '../sse.js';
import {
  BASE,
  WORK,
  TooManyAttemptsError,
  isBusy,
  retryAfterS,
  ServiceBusyError,
  authHeaders,
  putJson,
  patchJson,
  getJson,
} from './http.js';
import { exportedPdf } from './resumes.js';

export interface CoverLetterClient {
  /** From a tailored resume; `notes` steer it without grounding it. */
  generateCoverLetter(
    runId: string,
    onDelta: (text: string) => void,
    notes?: LetterNotes,
  ): Promise<CoverLetterView>;
  /**
   * From a pasted posting, grounded in the career profile. Rejects with
   * {@link NoCareerProfileError} when there is no profile to ground it in.
   */
  generateFromPosting(
    jobText: string,
    onDelta: (text: string) => void,
    notes?: LetterNotes,
  ): Promise<CoverLetterView>;
  listCoverLetters(): Promise<CoverLetterSummary[]>;
  getCoverLetter(id: string): Promise<CoverLetterView>;
  /** Archive or restore; resolves with when it was archived, or `null`. */
  archiveCoverLetter(id: string, archived: boolean): Promise<string | null>;
  /**
   * The candidate's own wording, and the date the letter is printed with.
   * Typing rather than writing: unmetered, and repeatable as often as they
   * like.
   */
  updateCoverLetter(
    id: string,
    edit: CoverLetterEdit,
  ): Promise<CoverLetterView>;
  /** Delete one letter; its resume is untouched. */
  deleteCoverLetter(id: string): Promise<void>;
  /**
   * The letter as a PDF, rendered by the service that renders resumes.
   * Rejects with {@link ExportError} when the plan does not include exporting.
   */
  exportCoverLetterPdf(id: string): Promise<Blob>;
}

/** There is no career profile to ground a letter from a posting in. */
export class NoCareerProfileError extends Error {
  constructor() {
    super('no career profile');
    this.name = 'NoCareerProfileError';
  }
}

/** Nothing the account holds covers the letter (`402`). */
export class LetterQuotaError extends Error {
  constructor() {
    super('nothing covers the letter');
    this.name = 'LetterQuotaError';
  }
}

/** Posts, then reads the letter stream: deltas as they come, then the letter. */
async function streamLetter(
  path: string,
  body: unknown,
  onDelta: (text: string) => void,
): Promise<CoverLetterView> {
  const res = await fetch(`${WORK}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 402) throw new LetterQuotaError();
  if (res.status === 409) throw new NoCareerProfileError();
  if (await isBusy(res)) throw new ServiceBusyError();
  if (res.status === 429) throw new TooManyAttemptsError(retryAfterS(res));
  if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
  let result: CoverLetterView | undefined;
  for await (const frame of parseSse(res.body)) {
    if (frame.event === 'delta') onDelta(frame.data);
    else if (frame.event === 'result') {
      result = JSON.parse(frame.data) as CoverLetterView;
    } else if (frame.event === 'error') {
      throw new Error('the letter could not be written');
    }
  }
  if (!result) throw new Error('stream ended without a result');
  return result;
}

/** The real cover-letter client backed by `fetch`. */
export function createCoverLetterClient(): CoverLetterClient {
  return {
    generateCoverLetter: (runId, onDelta, notes) =>
      streamLetter(
        `/runs/${runId}/cover-letter`,
        notes ? { notes } : {},
        onDelta,
      ),
    generateFromPosting: (jobText, onDelta, notes) =>
      streamLetter(
        '/cover-letters',
        { job_text: jobText, ...(notes && { notes }) },
        onDelta,
      ),
    listCoverLetters: () => getJson<CoverLetterSummary[]>('/cover-letters'),
    getCoverLetter: (id) => getJson<CoverLetterView>(`/cover-letters/${id}`),
    exportCoverLetterPdf: (id) => exportedPdf(`/cover-letters/${id}/export`),
    updateCoverLetter: (id, edit) =>
      patchJson<CoverLetterView>(`/cover-letters/${id}`, edit),
    archiveCoverLetter: async (id, archived) =>
      (
        await putJson<{ archived_at: string | null }>(
          `/cover-letters/${id}/archive`,
          { archived },
        )
      ).archived_at,
    deleteCoverLetter: async (id) => {
      const res = await fetch(`${BASE}/cover-letters/${id}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`delete failed: ${res.status}`);
    },
  };
}
