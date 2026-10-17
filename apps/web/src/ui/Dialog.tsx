import type { ReactNode } from 'react';
import {
  Dialog as ShadDialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { m } from '../i18n/index.js';

export interface DialogProps {
  open: boolean;
  /** Escape, the overlay and the close button ask through this; a busy caller may ignore it. */
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /**
   * `wide` for a form with a large text box, `reading` for long prose that
   * scrolls inside the dialog, `sheet` for a document page.
   */
  size?: 'default' | 'wide' | 'reading' | 'sheet';
  /** A visible close control beside the title, for dialogs that hold a flow. */
  closable?: boolean;
  className?: string;
}

const SIZE: Record<NonNullable<DialogProps['size']>, string> = {
  default: 'sm:max-w-md',
  wide: 'sm:max-w-2xl',
  reading: 'sm:max-w-3xl max-h-[85vh] grid-rows-[auto_minmax(0,1fr)_auto]',
  sheet: 'sm:max-w-4xl max-h-[92vh] grid-rows-[auto_minmax(0,1fr)_auto]',
};

/**
 * A modal over the page, drawn by shadcn/ui on Base UI (`web-redesign`, #123):
 * focus is trapped and returned, Escape and the overlay close it. An adapter
 * over `@/components/ui/dialog` so existing screens keep their call sites.
 */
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
  const scrolls = size === 'reading' || size === 'sheet';
  return (
    <ShadDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        showCloseButton={closable}
        closeLabel={m.common_close()}
        className={cn(SIZE[size], className)}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div
          className={cn(
            'text-sm text-muted-foreground [&>p+p]:mt-3',
            scrolls && 'min-h-0 overflow-y-auto overflow-x-hidden',
          )}
        >
          {children}
        </div>
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </ShadDialog>
  );
}
