import { cx } from './cx.js';
import { Spinner } from './Spinner.js';

export interface LoadingStateProps {
  /** Announced to assistive tech; never drawn. Defaults to "Loading". */
  label?: string;
  className?: string;
}

/**
 * A page waiting for its content.
 *
 * The sibling of `EmptyState`, and centred for the same reason: a spinner
 * stranded in the top-left of an otherwise blank screen reads as a fragment of a
 * page that failed rather than as a page on its way.
 *
 * The word "Loading…" is deliberately not drawn. The spinner already says it,
 * and a page that spells it out puts a line of text on screen that will be gone
 * in a moment and replaced by something laid out differently — a flash of
 * furniture. `Spinner` keeps the label in its own visually-hidden `role=status`,
 * so a screen reader is told exactly what the animation conveys and nothing is
 * lost by leaving it undrawn.
 */
export function LoadingState({
  label = 'Loading',
  className,
}: LoadingStateProps) {
  return (
    <div className={cx('ui-loading', className)}>
      <Spinner label={label} size="1.75rem" />
    </div>
  );
}
