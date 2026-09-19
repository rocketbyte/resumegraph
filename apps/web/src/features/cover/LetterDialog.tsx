import { useEffect, useState } from 'react';
import type { CoverLetterView } from '@cvgs/core';
import type { CoverLetterClient } from '../../api.js';
import { Button, Dialog } from '../../ui/index.js';
import { CopyLetterButton } from './CopyLetterButton.js';
import { DownloadLetterButton } from './DownloadLetterButton.js';
import { LetterSheet } from './LetterSheet.js';

export interface LetterDialogProps {
  /** The letter to show, or null when closed. */
  letterId: string | null;
  client: Pick<CoverLetterClient, 'getCoverLetter' | 'exportCoverLetterPdf'>;
  onClose: () => void;
}

/** A saved letter, opened on the same page the composer writes it onto. */
export function LetterDialog({ letterId, client, onClose }: LetterDialogProps) {
  const [letter, setLetter] = useState<CoverLetterView | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!letterId) return;
    let alive = true;
    setLetter(null);
    setFailed(false);
    client
      .getCoverLetter(letterId)
      .then((view) => alive && setLetter(view))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [letterId, client]);

  return (
    <Dialog
      open={letterId !== null}
      onClose={onClose}
      title={letter?.target_role ?? 'Cover letter'}
      size="sheet"
      closable
      footer={
        letter ? (
          <>
            <CopyLetterButton letter={letter} />
            <DownloadLetterButton letter={letter} client={client} />
            <Button onClick={onClose}>Done</Button>
          </>
        ) : undefined
      }
    >
      {failed ? (
        <p className="composer-error" role="alert">
          Couldn’t load that cover letter.
        </p>
      ) : letter ? (
        <LetterSheet letter={letter.letter} date={letter.created_at} />
      ) : (
        <p className="composer-writing__status" role="status">
          Opening your letter…
        </p>
      )}
    </Dialog>
  );
}
