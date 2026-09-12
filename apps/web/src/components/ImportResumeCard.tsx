import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUPPORTED_RESUME_TYPES } from '@cvgs/core';
import {
  createBlankRunClient,
  ImportError,
  type BlankRunClient,
} from '../api.js';
import { Card, Dropzone, Icon, Spinner } from '../ui/index.js';

export interface ImportResumeCardProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: BlankRunClient;
}

/** What each failure means, in the one sentence that says what to do next. */
const FAILURE: Record<ImportError['reason'], string> = {
  unsupported: 'That file type isn’t supported — please choose a PDF.',
  too_large: 'That file is too large. The limit is 5 MB.',
  /*
   * The scanned-document case, and the reason it has a sentence of its own. A
   * photographed or scanned résumé carries no text to extract, so it would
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
 * The second way to start a document: from a résumé the candidate already has.
 *
 * A TILE beside the blank page rather than a question asked after pressing it.
 * The blank tile says "start from scratch and write it yourself"; pressing that
 * and being asked "blank or upload?" would be a click that carries no
 * information and contradicts the label just pressed. Two starting points are
 * two tiles.
 *
 * The upload itself is a plain file picker, NOT a second choice screen — by the
 * time this opens the candidate has already said what they want.
 *
 * ## What it costs, said before the file is chosen
 *
 * Unlike the blank page, this one is billable: reading a document is a model
 * call. The tile says so in its lede, where it is read before anything is
 * spent — not in a dialog after the file is picked, and never only on the bill.
 *
 * @pii The file is the candidate's résumé. It is handed straight to the intake
 * endpoint that already stores résumés owner-scoped; this component keeps no
 * copy, and the extracted text never passes through it.
 */
export function ImportResumeCard({ client }: ImportResumeCardProps) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  /* Held so a second attempt after a failure does not read a stale file. */
  const latest = useRef(0);

  async function importFile(file: File) {
    if (busy) return;
    const attempt = ++latest.current;
    setBusy(true);
    setError(null);
    setName(file.name);
    try {
      const { run_id } = await (client ?? createBlankRunClient()).importResume(
        file,
      );
      if (attempt !== latest.current) return;
      /* Straight into the editor, as the blank tile does — and here the editor
         IS the review: every extracted field is already editable in it, which
         is a better correction surface than a read-only diff would be. */
      navigate(`/resumes/${run_id}/editor`);
    } catch (e) {
      if (attempt !== latest.current) return;
      setError(
        e instanceof ImportError
          ? FAILURE[e.reason]
          : 'Something went wrong reading that file. Please try again.',
      );
      setName(null);
      setBusy(false);
    }
  }

  return (
    <Card interactive className="doc-card doc-card--new">
      <Dropzone
        onFile={(f) => void importFile(f)}
        accept={SUPPORTED_RESUME_TYPES.join(',')}
        label="Upload a resume to start from"
        hasFile={Boolean(name)}
        error={Boolean(error)}
        className="doc-new doc-new--import"
      >
        {/* The same frame the miniatures sit in, so this is a PAGE in a row of
            pages — and at the same proportions, so the row does not step. */}
        <span className="doc-card__preview doc-new__page">
          <span className="doc-new__mark" aria-hidden="true">
            {busy ? <Spinner /> : <Icon name="upload" size={26} />}
          </span>
        </span>
        <span className="doc-new__label">
          {busy ? 'Reading it…' : 'From an existing resume'}
        </span>
        <span className="doc-new__lede">
          {error ??
            'Upload a PDF and we’ll fill in the fields. Uses 1 import from your allowance.'}
        </span>
      </Dropzone>
    </Card>
  );
}
