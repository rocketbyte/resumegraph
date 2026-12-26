import { useState } from 'react';
import type { CoverLetterView } from '@resumegraph/core';
import { toast } from 'sonner';
import {
  ExportError,
  TooManyAttemptsError,
  type CoverLetterClient,
} from '../../api.js';
import { m } from '../../i18n/index.js';
import { limitReached } from '../../relativeTime.js';
import { IconDownload } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

/** A file name from the letter's own words, never from an id. */
function fileName(letter: CoverLetterView): string {
  const parts = [
    letter.letter.signature,
    letter.target_role,
    m.cover_file_word(),
  ]
    .filter(Boolean)
    .join(' ');
  return `${parts
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')}.pdf`;
}

/**
 * Downloads the letter as the product's own PDF — the same page it is shown
 * on, printed by the same renderer the resume export uses.
 *
 * A failure says so rather than falling back to the browser's print, which
 * would print the application around the letter instead of the letter.
 */
export function DownloadLetterButton({
  letter,
  client,
}: {
  letter: CoverLetterView;
  client: Pick<CoverLetterClient, 'exportCoverLetterPdf'>;
}) {
  const [state, setState] = useState<'idle' | 'running' | 'failed' | 'gated'>(
    'idle',
  );

  async function download() {
    setState('running');
    try {
      const url = URL.createObjectURL(
        await client.exportCoverLetterPdf(letter.id),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName(letter);
      link.click();
      /* Revoked on the next task: Safari starts the download asynchronously
         after `click()`, and revoking in the same one cancels it. */
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setState('idle');
    } catch (error) {
      if (error instanceof TooManyAttemptsError) {
        toast.warning(limitReached('download', error.retryAfterS));
        setState('idle');
        return;
      }
      const gated =
        error instanceof ExportError && error.reason === 'not_entitled';
      setState(gated ? 'gated' : 'failed');
    }
  }

  return (
    <>
      {state === 'gated' && (
        <p
          className="text-(length:--text-sm) text-(--color-danger)"
          role="alert"
        >
          {m.letter_download_gated()}
        </p>
      )}
      {state === 'failed' && (
        <p
          className="text-(length:--text-sm) text-(--color-danger)"
          role="alert"
        >
          {m.letter_download_failed()}
        </p>
      )}
      <Button
        variant="outline"
        disabled={state === 'running'}
        onClick={() => void download()}
      >
        <IconDownload size={16} />
        {state === 'running' ? m.common_preparing() : m.letter_download_pdf()}
      </Button>
    </>
  );
}
