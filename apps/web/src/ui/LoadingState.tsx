import { cx } from './cx.js';
import { DocumentLoader } from './DocumentLoader.js';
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
 * It draws a resume rather than spinning a circle, because every surface that
 * uses it is waiting for a document. A `Spinner` is still the right thing
 * INSIDE a button or mid-sentence, where a picture of a page would be absurd —
 * that is the line between the two, not "old" and "new".
 *
 * The word "Loading…" is deliberately not drawn. The spinner already says it,
 * and a page that spells it out puts a line of text on screen that will be gone
 * in a moment and replaced by something laid out differently — a flash of
 * furniture. `Spinner` keeps the label in its own visually-hidden `role=status`,
 * so a screen reader is told exactly what the animation conveys and nothing is
 * lost by leaving it undrawn. `DocumentLoader` keeps the same contract.
 */
export function LoadingState({
  label = m.common_loading(),
  className,
}: LoadingStateProps) {
  return (
    <div className={cx('ui-loading', className)}>
      <DocumentLoader label={label} size="6.5rem" />
    </div>
  );
}
