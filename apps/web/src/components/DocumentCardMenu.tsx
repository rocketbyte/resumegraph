import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { RunSummary } from '@cvgs/core';
import { Icon, useDismiss } from '../ui/index.js';

export interface DocumentCardMenuProps {
  run: RunSummary;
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
export function DocumentCardMenu({ run }: DocumentCardMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);

  const pending = run.status === 'awaiting_answers';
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
        aria-label={`More for ${run.target_role ?? 'this resume'}`}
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

          {editable ? (
            <Link
              to={`/resumes/${run.run_id}/editor`}
              role="menuitem"
              className="doc-menu__item"
              onClick={close}
            >
              <Icon name="auto_fix" size={16} />
              Edit design
            </Link>
          ) : (
            <span
              className="doc-menu__item doc-menu__item--off"
              role="menuitem"
              aria-disabled
            >
              <Icon name="auto_fix" size={16} />
              Edit design
              <em className="doc-menu__hint">
                {pending ? 'after the interview' : 'no document yet'}
              </em>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
