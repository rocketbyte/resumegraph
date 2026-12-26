import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode, ResumeLanguages } from '@resumegraph/core';
import {
  ServiceBusyError,
  TooManyAttemptsError,
  TranslationQuotaError,
  type TranslationClient,
} from '../../api.js';

export type TranslationFailure = 'quota' | 'limited' | 'busy' | 'failed';

export interface ResumeTranslation {
  /** Each language's standing; null until the first read lands. */
  languages: ResumeLanguages | null;
  /** The language being switched to, while a switch is in flight. */
  switching: LanguageCode | null;
  failure: TranslationFailure | null;
  /** With `limited`: seconds until it may be tried again. */
  retryAfterS?: number;
  switchTo: (language: LanguageCode) => Promise<void>;
  /** Re-read the standings — after an edit elsewhere, or on opening the menu. */
  refresh: () => void;
}

/**
 * The preview's translation state: what each language is, and switching.
 *
 * One switch at a time — a second choice while one is in flight is ignored
 * rather than queued, because the second would be made against a resume the
 * first is about to replace. `onSwitched` runs after a successful switch so
 * the screen reloads the resume it now shows.
 */
export function useResumeTranslation(
  runId: string | undefined,
  client: TranslationClient,
  onSwitched: () => Promise<void> | void,
): ResumeTranslation {
  const [languages, setLanguages] = useState<ResumeLanguages | null>(null);
  const [switching, setSwitching] = useState<LanguageCode | null>(null);
  const [failure, setFailure] = useState<TranslationFailure | null>(null);
  const [retryAfterS, setRetryAfterS] = useState<number>();
  const inFlight = useRef(false);
  const [reads, setReads] = useState(0);

  useEffect(() => {
    if (!runId) return;
    let alive = true;
    client
      .getLanguages(runId)
      .then((next) => alive && setLanguages(next))
      // The menu still works without standings: every language is offered.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [runId, client, reads]);

  const switchTo = useCallback(
    async (language: LanguageCode) => {
      if (!runId || inFlight.current) return;
      inFlight.current = true;
      setSwitching(language);
      setFailure(null);
      try {
        setLanguages(await client.switchLanguage(runId, language));
        await onSwitched();
      } catch (error) {
        setRetryAfterS(
          error instanceof TooManyAttemptsError ? error.retryAfterS : undefined,
        );
        setFailure(
          error instanceof TranslationQuotaError
            ? 'quota'
            : error instanceof TooManyAttemptsError
              ? 'limited'
              : error instanceof ServiceBusyError
                ? 'busy'
                : 'failed',
        );
      } finally {
        inFlight.current = false;
        setSwitching(null);
      }
    },
    [runId, client, onSwitched],
  );

  const refresh = useCallback(() => setReads((n) => n + 1), []);

  return { languages, switching, failure, retryAfterS, switchTo, refresh };
}
