import {
  UnauthorizedError,
  type LanguageCode,
  type ResumeLanguages,
} from '@resumegraph/core';
import {
  WORK,
  ServiceBusyError,
  TooManyAttemptsError,
  isBusy,
  retryAfterS,
  authHeaders,
  getJson,
} from './http.js';

/**
 * Translating a resume (#100). Its own client rather than two more members of
 * `ResumeClient`: every screen that reads resumes would otherwise have to fake
 * a capability only the preview uses.
 */
export interface TranslationClient {
  /** Each language's standing against the resume as it is now. */
  getLanguages(runId: string): Promise<ResumeLanguages>;
  /**
   * Make the resume in `language` the main one. Free when that language is
   * saved for the current content; otherwise it translates, and rejects with
   * {@link TranslationQuotaError} when the month's translations are spent, or
   * `TooManyAttemptsError` at the daily safety limit.
   */
  switchLanguage(
    runId: string,
    language: LanguageCode,
  ): Promise<ResumeLanguages>;
}

/** The month's translations are spent (`402`). */
export class TranslationQuotaError extends Error {
  constructor() {
    super('translation allowance spent');
    this.name = 'TranslationQuotaError';
  }
}

export function createTranslationClient(): TranslationClient {
  return {
    getLanguages: (runId) =>
      getJson<ResumeLanguages>(`/runs/${runId}/languages`),
    switchLanguage: async (runId, language) => {
      // Long work: a translation is a model call.
      const res = await fetch(`${WORK}/runs/${runId}/language`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ language }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 402) throw new TranslationQuotaError();
      if (await isBusy(res)) throw new ServiceBusyError();
      if (res.status === 429) throw new TooManyAttemptsError(retryAfterS(res));
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as ResumeLanguages;
    },
  };
}
