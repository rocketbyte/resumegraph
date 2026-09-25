import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog, Icon, useDismiss } from '../ui/index.js';
import { m } from '../i18n/index.js';

export interface ItemMenuProps {
  /** What the item is called — names the trigger and the delete question. */
  title: string;
  /** The list's accessible name, e.g. "Resume actions". */
  label: string;
  archived: boolean;
  /** Archive (`true`) or restore (`false`); rejects when it did not happen. */
  onArchive: (archived: boolean) => Promise<void>;
  /** What deleting removes, and what it leaves. */
  deleteNotice: ReactNode;
  /** Deletes; rejects when it did not happen. */
  onDelete: () => Promise<void>;
  /** The item's own entries, above Archive and Delete. */
  children: (close: () => void) => ReactNode;
}

/**
 * The overflow menu every library item shares: its own entries, then Archive
 * or Restore, then Delete behind a confirmation. One place for the parts that
 * must behave the same for a resume and a cover letter.
 *
 * A real `<button>`, and a SIBLING of the item's stretched link rather than a
 * child of it: `<a>` may not contain interactive content, so the item stretches
 * its link with a pseudo-element and this raises itself above that.
 */
export function ItemMenu({
  title,
  label,
  archived,
  onArchive,
  deleteNotice,
  onDelete,
  children,
}: ItemMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<'archive' | 'delete' | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);

  async function toggleArchive() {
    setBusy(true);
    setFailed(null);
    try {
      await onArchive(!archived);
      close();
    } catch {
      /* The menu stays open and says so, rather than closing on an item
         that did not move. */
      setFailed('archive');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setFailed(null);
    try {
      await onDelete();
      setConfirming(false);
    } catch {
      /* The dialog stays open and says so. Closing it on a failure would
         leave the candidate believing the item was gone when it is not. */
      setFailed('delete');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="doc-menu" ref={root}>
      <button
        type="button"
        className="doc-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        /* Named, because a list of these is otherwise a page full of
           identical buttons. */
        aria-label={m.menu_more_for({ title })}
        title={m.menu_more()}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="more" size={18} />
      </button>

      {open && (
        <div className="doc-menu__list" role="menu" aria-label={label}>
          {children(close)}

          {/* Put away without losing it — between keeping and deleting. */}
          <button
            type="button"
            role="menuitem"
            className="doc-menu__item"
            disabled={busy}
            onClick={() => void toggleArchive()}
          >
            <Icon name={archived ? 'unarchive' : 'archive'} size={16} />
            {archived ? m.menu_restore() : m.menu_archive()}
          </button>
          {failed === 'archive' && (
            <p role="alert" className="doc-menu__error">
              {archived ? m.menu_restore_failed() : m.menu_archive_failed()}
            </p>
          )}

          {/* Last, and the only entry that cannot be undone. */}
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
            {m.menu_delete()}
          </button>
        </div>
      )}

      {/*
       * Confirmed before it happens, because it cannot be undone afterwards.
       * The danger variant on the button that deletes: the one action here
       * that cannot be undone must not look like the recommended way out.
       */}
      <Dialog
        open={confirming}
        onClose={() => (busy ? undefined : setConfirming(false))}
        title={m.menu_delete_title({ title })}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {m.menu_keep()}
            </Button>
            <Button
              variant="danger"
              disabled={busy}
              loading={busy}
              onClick={() => void remove()}
            >
              {m.menu_delete_confirm()}
            </Button>
          </>
        }
      >
        {deleteNotice}
        {failed === 'delete' && (
          <p role="alert" className="doc-menu__error">
            {m.menu_delete_failed()}
          </p>
        )}
      </Dialog>
    </div>
  );
}
