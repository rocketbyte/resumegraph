import { useEffect, useState } from 'react';
import {
  letterPrintedDate,
  type CoverLetterEdit,
  type CoverLetterView,
} from '@resumegraph/core';
import type { CoverLetterClient } from '../../api.js';
import { CopyLetterButton } from './CopyLetterButton.js';
import { DownloadLetterButton } from './DownloadLetterButton.js';
import { LetterEditor } from './LetterEditor.js';
import { LetterSheet } from './LetterSheet.js';
import { m } from '../../i18n/index.js';
import { IconPencil } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
        <p
          className="text-(length:--text-sm) text-(--color-danger)"
          role="alert"
        >
          {m.letter_save_failed()}
        </p>
      )}
      <Button
        variant="outline"
        disabled={saving}
        onClick={() => {
          setEditing(false);
          setDraft(null);
          setSaveFailed(false);
        }}
      >
        {m.common_cancel()}
      </Button>
      <Button disabled={saving} onClick={() => void save()}>
        {saving ? m.common_saving() : m.save_changes()}
      </Button>
    </>
  );

  const readFooter = letter && (
    <>
      <Button variant="outline" onClick={() => setEditing(true)}>
        <IconPencil size={16} />
        {m.common_edit()}
      </Button>
      <CopyLetterButton letter={letter} />
      <DownloadLetterButton letter={letter} client={client} />
      <Button onClick={onClose}>{m.common_done()}</Button>
    </>
  );

  return (
    <Dialog
      open={letterId !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        size="sheet"
        showCloseButton={true}
        closeLabel={m.common_close()}
      >
        <DialogHeader>
          <DialogTitle>
            {letter?.target_role ?? m.letter_cover_letter()}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          {failed ? (
            <p
              className="text-(length:--text-sm) text-(--color-danger)"
              role="alert"
            >
              {m.letter_load_failed()}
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
            <p
              className="text-(length:--text-sm) text-(--color-text-muted)"
              role="status"
            >
              {m.letter_opening()}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          {letter ? (editing ? editFooter : readFooter) : undefined}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
