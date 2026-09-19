import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Dialog, Field, Textarea } from '../ui/index.js';

export interface TailorToJobDialogProps {
  open: boolean;
  /** The document to tailor FROM — the one whose card was pressed. */
  runId: string;
  /** What that document is called, so the dialog names what it is working on. */
  title: string;
  onClose(): void;
}

/**
 * Ask for the posting, then hand the whole thing to the tailoring workspace.
 *
 * ## Why this dialog does not run the tailoring itself
 *
 * It would have to reimplement what `useRun.start` already does: intake the
 * document, intake the posting, create the run, and then deal with the case
 * where analysis comes back with NO questions — which is not "done", it still
 * needs answers submitted before the writer runs. A second copy of that would
 * be a second thing to get wrong, and the one that is wrong would be the copy
 * nobody exercises.
 *
 * It is also the wrong place to WAIT. Analysis is a model call measured in
 * seconds; the workspace has a staged progress view built for exactly that,
 * where a dialog has a spinner and a candidate wondering whether to press it
 * again.
 *
 * So this collects the one thing the library cannot infer — which job — and
 * carries it, with the source document, to the screen that owns the rest.
 *
 * ## Why it warns about the cost
 *
 * Every other control on a library card is free: open, rename, delete, download.
 * This one spends a resume from the candidate's allowance, reserved at
 * `POST /runs` before any model is called. A billable action that looks like its
 * free neighbours is a bill somebody did not agree to.
 */
export function TailorToJobDialog({
  open,
  runId,
  title,
  onClose,
}: TailorToJobDialogProps) {
  const navigate = useNavigate();
  const [jobText, setJobText] = useState('');
  const ready = jobText.trim().length > 0;

  function start() {
    if (!ready) return;
    /*
     * Router state, not a query string. A posting is long, often many hundreds
     * of words, and it is the candidate's own paste — it has no business in an
     * address bar, a history entry, or a referrer header.
     */
    navigate('/resumes/new', {
      state: { sourceRunId: runId, jobText: jobText.trim() },
    });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      /*
       * WIDE, because this is the one dialog in the app that is really a form.
       * At the default width a pasted posting is a column a few words across.
       */
      size="wide"
      /*
       * The title is the ACTION, not the action plus the document's name.
       * Naming the document here put a quoted date in a heading and wrapped it
       * onto two lines the moment a resume had a real name. The document is
       * named in the first line of the body instead, where a long name is a
       * sentence rather than a heading that breaks.
       */
      title="Tailor this resume to a job"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!ready} onClick={start}>
            Start tailoring
          </Button>
        </>
      }
    >
      {/*
       * What happens, in the order it happens to THEM: you paste, we adapt.
       *
       * "Rewrite" was the wrong verb — it sounds like the document they wrote
       * gets overwritten, which is the one thing this does not do. "A new resume
       * from" says the original survives before the note below has to promise
       * it.
       *
       * Framed as what the candidate GETS — a fit for the role, their best work
       * first — rather than as what the product refuses to do. Leading with a
       * denial ("never invents") answers a worry they have not had yet, in a
       * dialog whose job is to explain an offer.
       */}
      <p>
        Paste the job you’re applying for, and we’ll create a new resume from{' '}
        <strong>{title}</strong> — adapted to fit the role, with your most
        relevant achievements up front.
      </p>

      <Field
        label="Job posting"
        hint="Paste the whole thing — requirements, responsibilities, everything. The more detail, the better the match."
      >
        {({ id }) => (
          <Textarea
            id={id}
            value={jobText}
            rows={9}
            autoFocus
            placeholder="Paste the job posting here…"
            onChange={(e) => setJobText(e.target.value)}
          />
        )}
      </Field>

      {/*
       * The cost, set apart rather than stacked as a third grey paragraph.
       *
       * It was one: the field's hint and this note were the same size and
       * colour, one under the other, and read as a single block nobody would
       * finish. This is the sentence that must not be missed — every other
       * control on the card is free — so it is separated by a rule and carries
       * its own emphasis.
       */}
      <p className="tailor-job__cost">
        <strong>Uses 1 resume from your allowance.</strong> We’ll ask you a few
        quick questions first. Your original resume stays exactly as it is.
      </p>
    </Dialog>
  );
}
