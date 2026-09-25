import {
  useEffect,
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cx } from './cx.js';
import { m } from '../i18n/index.js';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  /** Optional footer (e.g. action buttons). */
  footer?: ReactNode;
  /**
   * How much room the panel needs.
   *
   * `default` is a question — a confirmation, a single field — and stays narrow
   * because a short line is easier to read and a confirmation that sprawls
   * looks like a form. `wide` is for a dialog the candidate has to WRITE in,
   * where the narrow panel turns a pasted job posting into a column six words
   * across.
   *
   * `reading` is for a dialog whose content is a DOCUMENT — long prose the
   * candidate reads rather than fills in. It is not `wide` with more pixels:
   * `wide` is sized around a textarea and grows with its content, and a posting
   * that grew would push its own close control off the bottom of the screen.
   * This one is bounded by the viewport and scrolls its body instead.
   */
  size?: 'default' | 'wide' | 'reading' | 'sheet';
  /** A visible close control beside the title, for dialogs that hold a flow. */
  closable?: boolean;
  /** Extra class on the panel, for a dialog with a frame of its own. */
  className?: string;
}

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])';

/** Focus-trapped modal over a scrim. ESC and scrim-click close it. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'default',
  closable = false,
  className,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();
    return () => previouslyFocused?.focus();
  }, [open]);

  if (!open) return null;

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const nodes = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!nodes || nodes.length === 0) return;
    const list = Array.from(nodes);
    const first = list[0];
    const last = list[list.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /*
   * Drawn in the BODY, not where it was declared.
   *
   * The scrim is `position: fixed; inset: 0`, which covers the viewport only
   * while no ancestor has made itself a containing block — and a `transform`
   * does exactly that. `.ui-card--interactive:hover` lifts a card by two
   * pixels, so a dialog opened from a control inside one was laid out against
   * THE CARD: a scrim the size of a library tile, with the panel centred in it.
   * `filter`, `perspective`, `backdrop-filter` and `contain` all do the same,
   * and any of them can arrive later on an ancestor nobody was thinking about
   * when they added it.
   *
   * A portal has the problem structurally rather than by convention: nothing
   * above it in the DOM can position it, clip it, or paint over it. The React
   * tree is unchanged, so context, state and the focus trap below are exactly
   * as they were — the same argument the resume's link popover already makes
   * for the same reason.
   */
  return createPortal(
    <div
      className="ui-dialog__scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={cx(
          'ui-dialog',
          size !== 'default' && `ui-dialog--${size}`,
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {closable ? (
          <div className="ui-dialog__head">
            <h2 id={titleId} className="ui-dialog__title">
              {title}
            </h2>
            <button
              type="button"
              className="ui-dialog__close"
              aria-label={m.common_close()}
              onClick={onClose}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        ) : (
          <h2 id={titleId} className="ui-dialog__title">
            {title}
          </h2>
        )}
        {/*
         * The body is a named region rather than bare children, so the spacing
         * between its paragraphs is the DIALOG's decision. Unwrapped, every
         * caller inherited whatever margin the surrounding page happened to
         * give a `<p>`, which in a card-heavy layout was none — three sentences
         * ran together as one grey block.
         */}
        <div className="ui-dialog__body">{children}</div>
        {footer ? <div className="ui-dialog__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
