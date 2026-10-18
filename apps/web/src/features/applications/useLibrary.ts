import { useCallback, useEffect, useState } from 'react';
import type {
  CoverLetterSummary,
  RunJobView,
  RunSummary,
  RunView,
} from '@resumegraph/core';

/** The library reads an application needs to name and offer its documents. */
export interface ApplicationLibrary {
  listRuns(): Promise<RunSummary[]>;
  listCoverLetters(): Promise<CoverLetterSummary[]>;
  getRun(runId: string): Promise<RunView>;
  getRunJob(runId: string): Promise<RunJobView>;
}

export type LibraryState =
  | { status: 'idle' | 'loading' | 'failed' }
  | {
      status: 'ready';
      runs: readonly RunSummary[];
      letters: readonly CoverLetterSummary[];
    };

/** Read on first use — the board never pays for it — and reloadable. */
export function useLibrary(library: ApplicationLibrary, wanted: boolean) {
  const [state, setState] = useState<LibraryState>({ status: 'idle' });
  const [generation, setGeneration] = useState(0);
  const reload = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    setState((s) => (s.status === 'ready' ? s : { status: 'loading' }));
    Promise.all([library.listRuns(), library.listCoverLetters()])
      .then(
        ([runs, letters]) =>
          alive && setState({ status: 'ready', runs, letters }),
      )
      .catch(() => alive && setState({ status: 'failed' }));
    return () => {
      alive = false;
    };
  }, [library, wanted, generation]);

  return { state, reload };
}
