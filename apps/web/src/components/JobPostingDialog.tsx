import { useEffect, useMemo, useState, type ReactElement } from 'react';
import {
  annotatePosting,
  type PostingBlock,
  type RunJobView,
} from '@cvgs/core';
import {
  createResumeClient,
  NoPostingError,
  type ResumeClient,
} from '../api.js';
import { Loader } from '../ui/index.js';
import './job-posting.css';
import { m } from '../i18n/index.js';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface JobPostingDialogProps {
  open: boolean;
  onClose: () => void;
  runId: string;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ResumeClient;
}

/**
 * The posting a resume was tailored against, read back as the candidate wrote
 * it, with the run's own findings marked on it.
 *
 * A MODAL rather than a page. Opening the posting is reference — check what this
 * was written for, then carry on reading the resume — and a route would unmount
 * the document, refetch the run on the way back, and return the reader to the
 * top of a resume they were halfway down. Its open state still lives in the URL
 * (`SavedResume` owns that), so Back closes it and the view can be linked;
 * a page bought nothing else.
 *
 * Fetched on OPEN, never with the run. A posting is unbounded free text and the
 * overwhelming majority of resume views never ask for it.
 *
 * @pii The posting is not the candidate's personal data — it describes an
 * employer's vacancy — but it is free text they pasted, and a real posting names
 * a recruiter and carries their address. It is displayed to the one person
 * entitled to it, as React text nodes (never as markup built from their input),
 * and it is not stored, logged, or copied anywhere by this component.
 */
export function JobPostingDialog({
  open,
  onClose,
  runId,
  client,
}: JobPostingDialogProps) {
  const resumeClient = useMemo(() => client ?? createResumeClient(), [client]);
  const [job, setJob] = useState<RunJobView | null>(null);
  const [error, setError] = useState<'missing' | 'failed' | null>(null);

  useEffect(() => {
    if (!open) return;
    /*
     * Nothing in the product edits a posting, so one that has been read is read
     * for the life of the page — re-opening the dialog costs no request.
     */
    if (job?.run_id === runId) return;
    let alive = true;
    setError(null);
    resumeClient
      .getRunJob(runId)
      .then((j) => alive && setJob(j))
      .catch(
        (e) =>
          alive && setError(e instanceof NoPostingError ? 'missing' : 'failed'),
      );
    return () => {
      alive = false;
    };
  }, [open, runId, resumeClient, job]);

  const blocks = useMemo(
    () => (job ? annotatePosting(job.text, job.requirements) : []),
    [job],
  );

  /*
   * Whether the legend is worth drawing. It explains the marks, so with nothing
   * marked it explains nothing — and a key to an empty map is noise on the one
   * screen that is supposed to be a document.
   */
  const marked = useMemo(
    () => blocks.some((b) => b.spans.some((s) => s.mark)),
    [blocks],
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        size="reading"
        showCloseButton={false}
        closeLabel={m.common_close()}
      >
        <DialogHeader>
          <DialogTitle>
            {
              <span className="posting__title">
                {m.posting_title()}
                {job?.title && (
                  <span className="posting__subtitle">
                    {[job.title, job.company].filter(Boolean).join(' · ')}
                  </span>
                )}
              </span>
            }
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          {error === 'missing' ? (
            <p className="muted">{m.posting_missing()}</p>
          ) : error === 'failed' ? (
            <Alert variant="destructive">{m.posting_failed()}</Alert>
          ) : !job ? (
            <p className="posting__loading">
              <Loader
                variant="writing"
                size="md"
                label={m.posting_loading_label()}
              />
              {m.posting_loading()}
            </p>
          ) : (
            <>
              {marked && <PostingLegend />}
              <article className="posting__text">{postingBody(blocks)}</article>
            </>
          )}
        </DialogBody>
        <DialogFooter>
          {
            /*
             * A visible way out.
             *
             * `Dialog` closes on ESC and on the scrim, and every other caller adds
             * its own buttons — so a dialog with no footer has no control at all.
             * That is survivable for a confirmation, which is read in one glance;
             * it is not for a document somebody scrolls, where the scrim may be
             * off-screen above and ESC is not a thing most people reach for.
             */
            <Button variant="outline" onClick={onClose}>
              {m.common_close()}
            </Button>
          }
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * What the two marks mean, in words.
 *
 * Required, not decorative: the marks differ by colour, and colour alone may not
 * be the only thing carrying a meaning.
 *
 * Each phrase is SET IN THE MARK IT DESCRIBES, so the legend is an example
 * rather than a description of one. The first attempt labelled a swatch —
 * "Highlighted · your resume evidences this" — which named the treatment twice
 * and said nothing the example does not already show, and "evidences" is a word
 * from the audit rather than from the candidate.
 */
function PostingLegend() {
  return (
    <p className="posting__legend">
      <mark className="posting__mark posting__mark--evidenced">
        {m.posting_evidenced()}
      </mark>
      <mark className="posting__mark posting__mark--gap">
        {m.posting_gap()}
      </mark>
    </p>
  );
}

/**
 * The posting's own blocks, as paragraphs, headings and list items.
 *
 * Consecutive items are gathered into one `<ul>` so a list reads as a list to a
 * screen reader — a run of stray `<li>`s is not one, and "list, 6 items" is most
 * of what the structure is for.
 */
function postingBody(blocks: PostingBlock[]): ReactElement[] {
  const out: ReactElement[] = [];
  let items: PostingBlock[] = [];

  const flush = () => {
    if (items.length === 0) return;
    out.push(
      <ul key={`list-${out.length}`} className="posting__list">
        {items.map((item, i) => (
          <li key={i}>{spansOf(item)}</li>
        ))}
      </ul>,
    );
    items = [];
  };

  for (const block of blocks) {
    if (block.kind === 'item') {
      items.push(block);
      continue;
    }
    flush();
    out.push(
      block.kind === 'heading' ? (
        <h3 key={out.length} className="posting__heading">
          {spansOf(block)}
        </h3>
      ) : (
        <p key={out.length}>{spansOf(block)}</p>
      ),
    );
  }
  flush();
  return out;
}

/**
 * One block's runs of text.
 *
 * The posting reaches the DOM only as text nodes: the marks come from a data
 * structure the domain produced, never from markup assembled out of the
 * candidate's pasted content.
 */
function spansOf(block: PostingBlock): ReactElement[] {
  return block.spans.map((span, i) =>
    span.mark ? (
      <mark
        key={i}
        className={`posting__mark posting__mark--${span.mark.status}`}
      >
        {span.text}
      </mark>
    ) : (
      <span key={i}>{span.text}</span>
    ),
  );
}
