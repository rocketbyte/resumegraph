import { useState } from 'react';
import { DOCUMENT_NAME_MAX } from '@resumegraph/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { m } from '../i18n/index.js';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface RenameDialogProps {
  open: boolean;
  runId: string;
  /**
   * What the document is called right now, derived title included. Shown as the
   * field's PLACEHOLDER, so an empty field reads as "unchanged" — which it is.
   */
  title: string;
  /** The stored name, if there is one. Absent means the title above is derived. */
  name?: string;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: Pick<ResumeClient, 'renameRun'>;
  onClose(): void;
  /** `null` when the name was cleared and the document is back to its derived title. */
  onRenamed?(runId: string, name: string | null): void;
}

/**
 * One field and a Save.
 *
 * Shared by the library card's menu and the editor, because a candidate who
 * renames a document in one place and then the other should meet the same
 * dialog rather than two designs of one idea — and because the rule that an
 * empty field CLEARS the name is the kind of thing two copies would eventually
 * disagree about.
 *
 * Nothing to confirm and nothing to warn about: renaming is the one operation
 * on a document that is completely reversible, which is also why the field is
 * allowed to be emptied.
 */
export function RenameDialog({
  open,
  runId,
  title,
  name,
  client,
  onClose,
  onRenamed,
}: RenameDialogProps) {
  /*
   * Seeded with the STORED name, not the derived title. Opening this on an
   * unnamed document should offer an empty field with the derived title behind
   * it, rather than asking the candidate to delete a date before they can type.
   */
  const [draft, setDraft] = useState(name ?? '');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit() {
    setBusy(true);
    setFailed(false);
    try {
      const saved = await (client ?? createResumeClient()).renameRun(
        runId,
        draft,
      );
      onRenamed?.(runId, saved);
      onClose();
    } catch {
      /* The dialog stays open holding what they typed. Closing it would report
         a rename that did not happen, and lose the text with it. */
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
        <DialogHeader>
          <DialogTitle>{m.rename_title()}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <Field>
            <FieldLabel>{m.rename_name()}</FieldLabel>
            <Input
              value={draft}
              placeholder={title}
              maxLength={DOCUMENT_NAME_MAX}
              autoFocus
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !busy) void submit();
              }}
            />
            <FieldDescription>{m.rename_hint()}</FieldDescription>
          </Field>
          {failed && (
            <p role="alert" className="m-0 text-(--color-danger)">
              {m.rename_failed()}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          {
            <>
              <Button variant="outline" disabled={busy} onClick={onClose}>
                {m.common_cancel()}
              </Button>
              <Button
                disabled={busy}
                loading={busy}
                onClick={() => void submit()}
              >
                {m.common_save()}
              </Button>
            </>
          }
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
