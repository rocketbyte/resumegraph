import { useRef, useState } from 'react';
import { SUPPORTED_RESUME_TYPES } from '@cvgs/core';
import { ImportError, type BlankRunClient } from '../api.js';
import { Dialog, Dropzone, Icon, Spinner } from '../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../features/billing/BillingProvider.js';
import { UsageGate } from '../features/billing/UsageGate.js';
import './start-resume.css';

export interface StartResumeDialogProps {
  open: boolean;
  onClose: () => void;
  client: BlankRunClient;
  /** Handed the new document's id, whichever way it was made. */
  onCreated: (runId: string) => void;
}

/** What each failure means, in the one sentence that says what to do next. */
const FAILURE: Record<ImportError['reason'], string> = {
  unsupported: 'That file type isn’t supported — please choose a PDF.',
  too_large: 'That file is too large. The limit is 5 MB.',
  /*
   * The scanned-document case, and why it has a sentence of its own. A
   * photographed or scanned resume carries no text to extract, so it would
   * otherwise produce an empty document that looks like the feature is broken —
   * and the candidate would have no idea it was the file rather than the app.
   */
  unreadable:
    'We couldn’t read any text in that file. If it’s a scan or a photo, a PDF exported from your word processor will work.',
  quota_exceeded:
    'You’ve used all your imports this month. Your allowance renews next month.',
  failed: 'Something went wrong reading that file. Please try again.',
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
      setError('Couldn’t start it — please try again.');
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
        e instanceof ImportError
          ? FAILURE[e.reason]
          : 'Something went wrong reading that file. Please try again.',
      );
      setBusy(null);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Start a new resume">
      <div className="start-choices">
        <button
          type="button"
          className="start-choice"
          onClick={() => void startBlank()}
          disabled={busy !== null}
        >
          <span className="start-choice__mark" aria-hidden="true">
            {busy === 'blank' ? <Spinner /> : <Icon name="add" size={22} />}
          </span>
          <span className="start-choice__body">
            <span className="start-choice__label">
              {busy === 'blank' ? 'Creating…' : 'Blank resume'}
            </span>
            <span className="start-choice__lede">
              Start from scratch and write it yourself. Free.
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
          label="Upload a resume to start from"
          className="start-choice start-choice--import"
        >
          <span className="start-choice__mark" aria-hidden="true">
            {busy === 'import' ? <Spinner /> : <Icon name="upload" size={22} />}
          </span>
          <span className="start-choice__body">
            <span className="start-choice__label">
              {busy === 'import' ? 'Reading it…' : 'From an existing resume'}
            </span>
            <span className="start-choice__lede">
              Upload a PDF and we’ll fill in the fields. Uses 1 import from your
              allowance.
            </span>
          </span>
        </Dropzone>
      </div>

      <UsageGate operation="source_addition" availability={importAvailable} />

      {error && (
        <p role="alert" className="start-choices__error">
          {error}
        </p>
      )}
    </Dialog>
  );
}
