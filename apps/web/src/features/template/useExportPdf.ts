import { useCallback, useState } from 'react';
import type { RunView } from '@resumegraph/core';
import { toast } from 'sonner';
import {
  ExportError,
  TooManyAttemptsError,
  type ResumeClient,
} from '../../api.js';
import { savePdfBlob } from './downloadResume.js';
import { m } from '../../i18n/index.js';
import { limitReached } from '../../relativeTime.js';

export type ExportStatus =
  | { state: 'idle' }
  | { state: 'running' }
  | { state: 'fell-back'; message: string }
  | { state: 'failed'; message: string };

/**
 * Downloading the resume as the product's own PDF, with the browser's print as
 * the fallback when it cannot be produced.
 *
 * ## Why there is a fallback at all
 *
 * The export is now a network call to a service that can be cold, restarting or
 * briefly unreachable — which is a worse availability story than `window.print()`
 * ever had, and `window.print()` is still right there. So a failed render does
 * not end in an apology: it opens the print dialog, which is exactly what this
 * button did before the renderer existed, and says that it did.
 *
 * Stacked with the server's artifact cache, that leaves the export with no
 * hard-fail state. A resume that has been exported before downloads even with
 * the renderer completely down, because the file already exists; one that has
 * not degrades to the path that worked before. The candidate always leaves with
 * a document.
 *
 * `not_entitled` is deliberately NOT fallen back from: it is an answer, not a
 * failure, and printing anyway would hand over the thing the plan gates.
 */
export function useExportPdf(client: ResumeClient) {
  const [status, setStatus] = useState<ExportStatus>({ state: 'idle' });

  const exportPdf = useCallback(
    async (run: RunView) => {
      setStatus({ state: 'running' });
      try {
        savePdfBlob(await client.exportPdf(run.run_id), run.result);
        setStatus({ state: 'idle' });
      } catch (error) {
        if (error instanceof ExportError && error.reason === 'not_entitled') {
          setStatus({
            state: 'failed',
            message: m.export_not_entitled(),
          });
          return;
        }
        /* Nothing failed: the same file may be asked for again shortly. */
        if (error instanceof TooManyAttemptsError) {
          toast.warning(limitReached('download', error.retryAfterS));
          setStatus({ state: 'idle' });
          return;
        }
        /*
         * Opened synchronously enough to still be a user-initiated action. A
         * print dialog raised from a promise a browser considers detached from
         * the click can be suppressed — but this promise began in the click that
         * called us, which every engine treats as the same gesture.
         */
        window.print();
        setStatus({
          state: 'fell-back',
          message: m.export_fell_back(),
        });
      }
    },
    [client],
  );

  return { status, exportPdf, clear: () => setStatus({ state: 'idle' }) };
}
