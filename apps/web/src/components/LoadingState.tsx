import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { m } from '../i18n/index.js';

export interface LoadingStateProps {
  /** Announced to assistive tech; never drawn. Defaults to "Loading". */
  label?: string;
  className?: string;
}

/**
 * A page waiting for its content — the SAME wait everywhere.
 *
 * There used to be a `scope` prop choosing between a page-sized indicator and a
 * boot-sized one. Two indicators for one meaning is a choice every caller had to
 * get right, and the app-scoped one was measurably wrong inside the shell: it
 * asks for `100dvh` in a region that is `100dvh` MINUS the top bar, so it landed
 * 104px below the middle and gave the routed area a scrollbar. Now there is one
 * indicator at one size, and WHERE it centres is decided by the container in
 * CSS rather than by an argument at the call site.
 *
 * The sibling of `EmptyState`, and centred for the same reason: an indicator
 * stranded in the top-left of an otherwise blank screen reads as a fragment of a
 * page that failed rather than as a page on its way.
 *
 * It shows the loader's writing variant at its largest: every surface that
 * uses it is waiting for a document, and the lines writing onto the sheet say
 * so. Inside a button or mid-sentence the small pulse variant is the right one.
 *
 * The word "Loading…" is deliberately not drawn. A page that spells it out puts
 * a line of text on screen that will be gone in a moment and replaced by
 * something laid out differently — a flash of furniture. `Loader` keeps the
 * label in its own visually-hidden `role=status`, so a screen reader is told
 * exactly what the animation conveys and nothing is lost by leaving it undrawn.
 */
export function LoadingState({
  label = m.common_loading(),
  className,
}: LoadingStateProps) {
  return (
    <div
      data-slot="loading-state"
      className={cn(
        /* Shown only if the wait lasts: a quick load flashes nothing. */
        'grid min-h-dvh flex-1 animate-wait-in place-items-center px-(--space-4) py-(--space-6) text-(--color-text-subtle)',
        className,
      )}
    >
      <Spinner label={label} className="size-6" />
    </div>
  );
}
