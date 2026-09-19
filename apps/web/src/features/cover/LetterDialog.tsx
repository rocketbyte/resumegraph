import { useEffect, useState } from 'react';
import {
  letterPrintedDate,
  type CoverLetterEdit,
  type CoverLetterView,
} from '@cvgs/core';
import type { CoverLetterClient } from '../../api.js';
import { Button, Dialog, Icon } from '../../ui/index.js';
import { CopyLetterButton } from './CopyLetterButton.js';
import { DownloadLetterButton } from './DownloadLetterButton.js';
import { LetterEditor } from './LetterEditor.js';
import { LetterSheet } from './LetterSheet.js';

export interface LetterDialogProps {
  /** The letter to show, or null when closed. */
  letterId: string | null;
  client: Pick<
    CoverLetterClient,
    'getCoverLetter' | 'exportCoverLetterPdf' | 'updateCoverLetter'
  >;
  onClose: () => void;
}

/**
 * A saved letter, opened on the same page the composer writes it onto — and
 * editable in place.
 *
 * Editing is typing: it costs nothing and may be repeated as often as the
 * candidate likes, which is why the letter is revised here rather than
 * rewritten by the model.
 */
export function LetterDialog({ letterId, client, onClose }: LetterDialogProps) {
  const [letter, setLetter] = useState<CoverLetterView | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  /** What has been typed but not yet saved. */
  const [draft, setDraft] = useState<CoverLetterEdit | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    if (!letterId) return;
    let alive = true;
    setLetter(null);
    setFailed(false);
    setEditing(false);
    setDraft(null);
    client
      .getCoverLetter(letterId)
      .then((view) => alive && setLetter(view))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [letterId, client]);

  async function save() {
    if (!letter) return;
    /* Nothing typed is not a failed save: the candidate opened the form and
       changed their mind, which is a close. */
    if (!draft) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setSaveFailed(false);
    try {
      setLetter(await client.updateCoverLetter(letter.id, draft));
      setEditing(false);
      setDraft(null);
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const editFooter = (
    <>
      {saveFailed && (
        <p className="composer-error" role="alert">
          Couldn’t save your changes. Try again.
        </p>
      )}
      <Button
        variant="secondary"
        disabled={saving}
        onClick={() => {
          setEditing(false);
          setDraft(null);
          setSaveFailed(false);
        }}
      >
        Cancel
      </Button>
      <Button disabled={saving} onClick={() => void save()}>
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
    </>
  );

  const readFooter = letter && (
    <>
      <Button variant="secondary" onClick={() => setEditing(true)}>
        <Icon name="edit" size={16} />
        Edit
      </Button>
      <CopyLetterButton letter={letter} />
      <DownloadLetterButton letter={letter} client={client} />
      <Button onClick={onClose}>Done</Button>
    </>
  );

  return (
    <Dialog
      open={letterId !== null}
      onClose={onClose}
      title={letter?.target_role ?? 'Cover letter'}
      size="sheet"
      closable
      footer={letter ? (editing ? editFooter : readFooter) : undefined}
    >
      {failed ? (
        <p className="composer-error" role="alert">
          Couldn’t load that cover letter.
        </p>
      ) : letter ? (
        editing ? (
          <LetterEditor letter={letter} onChange={setDraft} />
        ) : (
          <LetterSheet
            letter={letter.letter}
            date={letterPrintedDate(letter)}
          />
        )
      ) : (
        <p className="composer-writing__status" role="status">
          Opening your letter…
        </p>
      )}
    </Dialog>
  );
}
