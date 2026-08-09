import { cx } from './cx.js';
import { DocumentLoader } from './DocumentLoader.js';

export interface LoadingStateProps {
  /** Announced to assistive tech; never drawn. Defaults to "Loading". */
  label?: string;
  /**
   * Which surface is waiting — and therefore what the indicator centres in.
   *
   * `page` (the default) fills the content area it is placed in, so a route
   * waiting for its data centres inside the routed region, beside the sidebar
   * and under the top bar. `app` fills the viewport, for the boot states that
   * render BEFORE any of that chrome exists.
   *
   * The distinction is the container, not the indicator: this component is the
   * one place that decides how a wait is centred, so a screen never re-invents
   * it — `AppRoot` used to hand-roll its own centred wrapper around a bare
   * `Spinner`.
   */
  scope?: 'page' | 'app';
  className?: string;
}

/**
 * A page waiting for its content.
 *
 * The sibling of `EmptyState`, and centred for the same reason: an indicator
 * stranded in the top-left of an otherwise blank screen reads as a fragment of a
 * page that failed rather than as a page on its way.
 *
 * It draws a résumé rather than spinning a circle, because every surface that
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
  label = 'Loading',
  scope = 'page',
  className,
}: LoadingStateProps) {
  return (
    <div
      className={cx(
        'ui-loading',
        scope === 'app' && 'ui-loading--app',
        className,
      )}
    >
      <DocumentLoader
        label={label}
        size={scope === 'app' ? '6.5rem' : '5rem'}
      />
    </div>
  );
}
