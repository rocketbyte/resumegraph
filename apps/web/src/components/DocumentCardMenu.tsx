import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { RunSummary } from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { Button, Dialog, Icon, useDismiss } from '../ui/index.js';
import { RenameDialog } from './RenameDialog.js';

export interface DocumentCardMenuProps {
  run: RunSummary;
  /**
   * What this document is called, as the card worked it out.
   *
   * Passed in rather than derived again here: `documentTitle` needs a date
   * formatter, and a menu that built its own would be a second place deciding
   * what a document is called — which is the defect this change exists to fix,
   * reintroduced one component down.
   */
  title: string;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: Pick<ResumeClient, 'deleteRun' | 'renameRun' | 'archiveRun'>;
  /**
   * Told when this document was renamed, so the library can retitle the card
   * without re-listing. `null` means the name was cleared and the document is
   * back to its derived title.
   */
  onRenamed?: (runId: string, name: string | null) => void;
  /**
   * Told when this document is gone, so the list that owns it can drop the
   * card. The menu deletes; it does not decide what the screen shows
   * afterwards, and a card that removed itself would leave the library's own
   * count describing a document that is not there.
   */
  onDeleted?: (runId: string) => void;
  /** Told when it was archived or restored — `null` once restored. */
  onArchived?: (runId: string, archivedAt: string | null) => void;
}

/**
 * The overflow menu on a library card.
 *
 * The card itself is one big link to the résumé's review, which is the right
 * primary action and the only one it can express. This is where the others go —
 * starting with the editor, which the list otherwise has no route to at all: a
 * candidate wanting to change a design had to open the résumé and then press
 * Edit on the screen inside it.
 *
 * A real `<button>`, and a SIBLING of the card's link rather than a child of
 * it. `<a>` may not contain interactive content, so the card stretches its link
 * over itself with a pseudo-element instead (see `.doc-card__open`) and this
 * button raises itself above that. Nesting it would have been markup browsers
 * resolve by guessing, and the guess is usually "follow the link".
 */
export function DocumentCardMenu({
  run,
  title,
  client,
  onDeleted,
  onRenamed,
  onArchived,
}: DocumentCardMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /* The rename dialog's own flag, kept apart from the delete's `busy`: the two
     operations can each be open at their own moment, and one `busy` would have
     a failed delete greying out the rename's Save. */
  const [renaming, setRenaming] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);

  const archived = Boolean(run.archived_at);
  const [archiving, setArchiving] = useState(false);
  const [archiveFailed, setArchiveFailed] = useState(false);

  async function toggleArchive() {
    setArchiving(true);
    setArchiveFailed(false);
    try {
      const at = await (client ?? createResumeClient()).archiveRun(
        run.run_id,
        !archived,
      );
      close();
      onArchived?.(run.run_id, at);
    } catch {
      // The menu stays open and says so, rather than closing on a document
      // that did not move.
      setArchiveFailed(true);
    } finally {
      setArchiving(false);
    }
  }

  async function remove() {
    setBusy(true);
    setFailed(false);
    try {
      await (client ?? createResumeClient()).deleteRun(run.run_id);
      setConfirming(false);
      onDeleted?.(run.run_id);
    } catch {
      /* The dialog stays open and says so. Closing it on a failure would leave
         the candidate believing the document was gone when it is not. */
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const pending = run.status === 'awaiting_answers';
  /*
   * A document started from a blank page was never written for a posting, so
   * there is nothing to open. ABSENT rather than disabled — unlike the editor
   * below, this is not a gap that closes later, and an item captioned "never"
   * is worse than no item.
   *
   * `origin` rather than the presence of a role: the server derives `origin`
   * from whether the run holds a posting at all, which is the same condition
   * the posting endpoint answers 404 on. A tailored run still being analyzed
   * has no parsed role yet and its posting is readable — that candidate is
   * waiting, and the posting is the one thing there is to read.
   */
  const tailored = run.origin !== 'scratch';
  /*
   * A résumé that never finished has no document to edit, and one that failed
   * or is still being written has none yet. Listed and disabled rather than
   * hidden, with the reason — the rule `DownloadMenu` already follows for
   * `.docx`: naming a gap is cheaper than having it discovered.
   */
  const editable = run.status === 'done';

  return (
    <div className="doc-menu" ref={root}>
      <button
        type="button"
        className="doc-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        /* The résumé is named, because a list of these is a page full of
           identical buttons otherwise. */
        aria-label={`More for ${title}`}
        title="More"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="more" size={18} />
      </button>

      {open && (
        <div className="doc-menu__list" role="menu" aria-label="Resume actions">
          <Link
            to={
              pending
                ? `/resumes/${run.run_id}/interview`
                : `/resumes/${run.run_id}`
            }
            role="menuitem"
            className="doc-menu__item"
            onClick={close}
          >
            <Icon name={pending ? 'forum' : 'description'} size={16} />
            {pending ? 'Continue interview' : 'Open'}
          </Link>

          {/*
           * The posting the résumé was written for.
           *
           * A LINK to the preview with the posting open, not a second dialog
           * mounted on the library. The view already exists, its open state is
           * already addressable, and a copy here would be a second place
           * fetching and rendering a posting — which is how the two come to
           * disagree. It also lands the candidate on the résumé, which is what
           * they are comparing the posting against.
           */}
          {tailored && (
            <Link
              to={`/resumes/${run.run_id}?job`}
              role="menuitem"
              className="doc-menu__item"
              onClick={close}
            >
              <Icon name="work" size={16} />
              Job posting
            </Link>
          )}

          {editable ? (
            <Link
              to={`/resumes/${run.run_id}/editor`}
              role="menuitem"
              className="doc-menu__item"
              onClick={close}
            >
              <Icon name="edit" size={16} />
              Edit
            </Link>
          ) : (
            <span
              className="doc-menu__item doc-menu__item--off"
              role="menuitem"
              aria-disabled
            >
              <Icon name="edit" size={16} />
              Edit
              <em className="doc-menu__hint">
                {pending ? 'after the interview' : 'no document yet'}
              </em>
            </span>
          )}

          {/*
           * Renaming, offered for EVERY document rather than only one started
           * from a blank page.
           *
           * A résumé tailored to a posting is named after that posting, which
           * is a good default and a poor permanent name the moment there are
           * two applications to the same role. The candidate who needs to tell
           * two documents apart is the one this menu is for.
           */}
          <button
            type="button"
            role="menuitem"
            className="doc-menu__item"
            onClick={() => {
              close();
              setRenaming(true);
            }}
          >
            <Icon name="label" size={16} />
            Rename
          </button>

          {/*
           * Putting a finished application away without losing it — the
           * middle ground between keeping it in the grid and deleting it.
           */}
          <button
            type="button"
            role="menuitem"
            className="doc-menu__item"
            disabled={archiving}
            onClick={() => void toggleArchive()}
          >
            <Icon name={archived ? 'unarchive' : 'archive'} size={16} />
            {archived ? 'Restore' : 'Archive'}
          </button>
          {archiveFailed && (
            <p role="alert" className="doc-menu__error">
              {archived
                ? 'Couldn’t restore it — please try again.'
                : 'Couldn’t archive it — please try again.'}
            </p>
          )}

          {/*
           * Last in the menu, separated, and the only item here that cannot be
           * undone. Offered for EVERY run, not only a finished one: a run that
           * failed or that the candidate abandoned mid-interview is exactly the
           * kind they want rid of, and refusing to delete it would leave the
           * library holding documents with no way out.
           */}
          <button
            type="button"
            role="menuitem"
            className="doc-menu__item doc-menu__item--danger"
            onClick={() => {
              close();
              setConfirming(true);
            }}
          >
            <Icon name="delete" size={16} />
            Delete
          </button>
        </div>
      )}

      {/*
       * The same dialog the editor opens, mounted only while it is open so the
       * field is seeded from the name as it stands each time rather than held
       * from the first time this card was rendered.
       */}
      {renaming && (
        <RenameDialog
          open
          runId={run.run_id}
          title={title}
          name={run.name}
          client={client}
          onClose={() => setRenaming(false)}
          onRenamed={onRenamed}
        />
      )}

      {/*
       * Confirmed before it happens, because it cannot be undone afterwards —
       * the same shape the global résumé's delete already uses, so a candidate
       * meets one dialog for this operation and not two designs of it.
       */}
      <Dialog
        open={confirming}
        onClose={() => (busy ? undefined : setConfirming(false))}
        title={`Delete ${title}?`}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              Keep it
            </Button>
            {/*
             * The DANGER variant, which this dialog was not using. In the
             * accent blue it looked like the recommended way out of the
             * question — the colour every other primary action in the product
             * uses for "yes, go on". The one button here that cannot be undone
             * should not be the one that looks safest.
             */}
            <Button
              variant="danger"
              disabled={busy}
              loading={busy}
              onClick={() => void remove()}
            >
              Delete it
            </Button>
          </>
        }
      >
        <p>
          This deletes the résumé, the job it was written for, and your
          interview answers — along with any cover letter written from it.
        </p>
        <p>Your career profile stays. This can’t be undone.</p>
        {failed && (
          <p role="alert" className="doc-menu__error">
            Couldn’t delete it — please try again.
          </p>
        )}
      </Dialog>
    </div>
  );
}
