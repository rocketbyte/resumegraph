import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  IconArchive,
  IconArchiveOff,
  IconDotsVertical,
  IconTrash,
} from '@tabler/icons-react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Icon as TablerIcon } from '@tabler/icons-react';
import { m } from '../i18n/index.js';
import { Button } from '@/components/ui/button';

export interface ItemMenuProps {
  /** What the item is called — names the trigger and the delete question. */
  title: string;
  /** The menu's accessible name, e.g. "Resume actions". */
  label: string;
  archived: boolean;
  /** Archive (`true`) or restore (`false`); rejects when it did not happen. */
  onArchive: (archived: boolean) => Promise<void>;
  /** What deleting removes, and what it leaves. */
  deleteNotice: ReactNode;
  /** Deletes; rejects when it did not happen. */
  onDelete: () => Promise<void>;
  /** The item's own entries (`ItemMenuItem`s), above Archive and Delete. */
  children: (close: () => void) => ReactNode;
  /** Which way the menu opens from its trigger. */
  side?: 'top' | 'bottom';
}

export interface ItemMenuItemProps {
  icon: TablerIcon;
  children: ReactNode;
  /** A destination: the entry is a link. */
  to?: string;
  onSelect?: (event: React.MouseEvent) => void;
  /** Present and named, but unavailable — with the reason beside it. */
  disabled?: boolean;
  hint?: ReactNode;
}

/** One entry of an `ItemMenu`: a menu item, or a link that is one. */
export function ItemMenuItem({
  icon: ItemIcon,
  children,
  to,
  onSelect,
  disabled,
  hint,
}: ItemMenuItemProps) {
  return (
    <DropdownMenuItem
      disabled={disabled}
      onClick={onSelect}
      render={to && !disabled ? <Link to={to} /> : undefined}
    >
      <ItemIcon size={16} />
      {children}
      {hint && (
        <em className="ml-auto pl-2 text-xs not-italic text-muted-foreground">
          {hint}
        </em>
      )}
    </DropdownMenuItem>
  );
}

/**
 * The overflow menu every library item shares: its own entries, then Archive
 * or Restore, then Delete behind a confirmation — drawn by shadcn/ui, so it is
 * a real menu (arrow keys, typeahead, focus returned to the trigger).
 */
export function ItemMenu({
  title,
  label,
  archived,
  onArchive,
  deleteNotice,
  onDelete,
  children,
  side = 'bottom',
}: ItemMenuProps) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<'archive' | 'delete' | null>(null);
  const close = () => setOpen(false);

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
      /* Stays open and says so: closing on a failure would leave the
         candidate believing the item was gone. */
      setFailed('delete');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative z-1 ml-auto">
      <DropdownMenu
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setFailed((f) => (f === 'archive' ? null : f));
        }}
      >
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              aria-label={m.menu_more_for({ title })}
              title={m.menu_more()}
              className="size-8 p-0 text-muted-foreground"
            />
          }
        >
          <IconDotsVertical className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={side}
          align="end"
          aria-label={label}
          className="min-w-48"
        >
          {children(close)}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            closeOnClick={false}
            disabled={busy}
            onClick={() => void toggleArchive()}
          >
            {archived ? <IconArchiveOff /> : <IconArchive />}
            {archived ? m.menu_restore() : m.menu_archive()}
          </DropdownMenuItem>
          {failed === 'archive' && (
            <p role="alert" className="px-2 py-1 text-xs text-destructive">
              {archived ? m.menu_restore_failed() : m.menu_archive_failed()}
            </p>
          )}
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              close();
              setConfirming(true);
            }}
          >
            <IconTrash />
            {m.menu_delete()}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={confirming}
        onOpenChange={(next) => {
          if (!next && !busy) setConfirming(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {m.menu_delete_title({ title })}
            </AlertDialogTitle>
            <AlertDialogDescription render={<div />} className="grid gap-3">
              {deleteNotice}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {failed === 'delete' && (
            <p role="alert" className="text-sm text-destructive">
              {m.menu_delete_failed()}
            </p>
          )}
          <AlertDialogFooter>
            {/* The way out is the calm one; the irreversible one is red. */}
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {m.menu_keep()}
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              loading={busy}
              onClick={() => void remove()}
            >
              {m.menu_delete_confirm()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
