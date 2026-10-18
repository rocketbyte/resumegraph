import { useRef, useState } from 'react';
import { SUPPORTED_RESUME_TYPES } from '@cvgs/core';
import { ImportError, type BlankRunClient } from '../api.js';
import { Dropzone, Loader } from '../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../features/billing/BillingProvider.js';
import { UsageGate } from '../features/billing/UsageGate.js';
import './start-resume.css';
import { m } from '../i18n/index.js';
import { IconPlus, IconUpload } from '@tabler/icons-react';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface StartResumeDialogProps {
  open: boolean;
  onClose: () => void;
  client: BlankRunClient;
  /** Handed the new document's id, whichever way it was made. */
  onCreated: (runId: string) => void;
  /**
   * A template chosen before arriving here (the landing page's gallery). Named
   * so the candidate knows both ways in will start in it.
   */
  templateName?: string;
}

/** What each failure means, in the one sentence that says what to do next. */
const FAILURE: Record<ImportError['reason'], () => string> = {
  unsupported: m.import_err_unsupported,
  too_large: m.import_err_too_large,
  /*
   * The scanned-document case, and why it has a sentence of its own. A
   * photographed or scanned resume carries no text to extract, so it would
   * otherwise produce an empty document that looks like the feature is broken —
   * and the candidate would have no idea it was the file rather than the app.
   */
  unreadable: m.import_err_unreadable,
  quota_exceeded: m.import_err_quota,
  failed: m.import_err_failed,
};

/**
 * The two ways to start a document, asked once.
 *
 * The tile that opens this is named for the QUESTION it asks — "New resume" —
 * rather than for one of the answers. That matters: a control labelled "blank"
 * which then asks whether blank was meant is a click that carries no
 * information and contradicts the label just pressed. Naming the tile for the
 * choice is what makes asking it honest.
 *
 * Both answers are on ONE screen, and the import half is a dropzone rather than
 * a button that opens another one. A candidate who has already decided should
 * not have to press twice, and a dialog whose second step is a file picker is
 * two dialogs wearing one title.
 *
 * ## Cost, stated before it is spent
 *
 * Blank is free and importing is a model call. Each option says which, here,
 * before either is chosen — not afterwards, and never only on the bill.
 *
 * @pii The file is the candidate's resume. It goes straight to the intake
 * endpoint that already stores resumes owner-scoped; this component keeps no
 * copy and the extracted text never passes through it.
 */
export function StartResumeDialog({
  open,
  onClose,
  client,
  onCreated,
  templateName,
}: StartResumeDialogProps) {
  const [busy, setBusy] = useState<'blank' | 'import' | null>(null);
  const [error, setError] = useState<string | null>(null);
  /* So a second attempt after a failure cannot be overtaken by the first. */
  const latest = useRef(0);
  const importAvailable = useAvailability('source_addition');
  const refreshUsage = useRefreshUsage();

  async function startBlank() {
    if (busy) return;
    const attempt = ++latest.current;
    setBusy('blank');
    setError(null);
    try {
      const { run_id } = await client.createBlankRun();
      if (attempt === latest.current) onCreated(run_id);
    } catch {
      if (attempt !== latest.current) return;
      setError(m.start_err_retry());
      setBusy(null);
    }
  }

  async function startFromFile(file: File) {
    if (busy || importAvailable?.allowed === false) return;
    const attempt = ++latest.current;
    setBusy('import');
    setError(null);
    try {
      const { run_id } = await client.importResume(file);
      refreshUsage();
      if (attempt === latest.current) onCreated(run_id);
    } catch (e) {
      if (attempt !== latest.current) return;
      setError(
        e instanceof ImportError ? FAILURE[e.reason]() : m.import_err_failed(),
      );
      setBusy(null);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
        <DialogHeader>
          <DialogTitle>{m.start_title()}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          {templateName && (
            <p className="start-choices__template">
              {m.start_with_template({ template: templateName })}
            </p>
          )}
          <div className="start-choices">
            <button
              type="button"
              className="start-choice"
              onClick={() => void startBlank()}
              disabled={busy !== null}
            >
              <span className="start-choice__mark" aria-hidden="true">
                {busy === 'blank' ? (
                  <Loader variant="pulse" size="sm" />
                ) : (
                  <IconPlus size={22} />
                )}
              </span>
              <span className="start-choice__body">
                <span className="start-choice__label">
                  {busy === 'blank' ? m.start_creating() : m.start_blank()}
                </span>
                <span className="start-choice__lede">
                  {m.start_blank_lede()}
                </span>
              </span>
            </button>

            {/*
             * A DROPZONE, not a button that opens one. Choosing this option and
             * choosing the file are the same intention, and splitting them across
             * two presses buys nothing.
             */}
            <Dropzone
              onFile={(f) => void startFromFile(f)}
              accept={SUPPORTED_RESUME_TYPES.join(',')}
              label={m.start_upload_label()}
              className="start-choice start-choice--import"
            >
              <span className="start-choice__mark" aria-hidden="true">
                {busy === 'import' ? (
                  <Loader variant="pulse" size="sm" />
                ) : (
                  <IconUpload size={22} />
                )}
              </span>
              <span className="start-choice__body">
                <span className="start-choice__label">
                  {busy === 'import' ? m.start_reading() : m.start_existing()}
                </span>
                <span className="start-choice__lede">
                  {m.start_existing_lede()}
                </span>
              </span>
            </Dropzone>
          </div>

          <UsageGate
            operation="source_addition"
            availability={importAvailable}
          />

          {error && (
            <p role="alert" className="start-choices__error">
              {error}
            </p>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
