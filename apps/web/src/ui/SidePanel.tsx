import type { ReactNode } from 'react';
import { cx } from './cx.js';

export interface SidePanelProps {
  /** Names the panel as a landmark. Required: it is a region, not decoration. */
  label: string;
  /** Which edge it docks to. */
  side?: 'right' | 'left';
  /** Chrome above the scrolling area — a tab bar, a title. Never scrolls. */
  header?: ReactNode;
  /** Chrome below it — the actions. Never scrolls. */
  footer?: ReactNode;
  /** The only part that scrolls. */
  children: ReactNode;
  /** A focus target for a skip link, so the panel is reachable by keyboard. */
  id?: string;
  className?: string;
}

/**
 * A floating panel docked to the side of the screen, vertically centred.
 *
 * **Generic on purpose.** The résumé editor is the first screen to need one,
 * but nothing here knows about résumés, templates or styles — it is a shape:
 * chrome that stays, a middle that scrolls, and a position that does not move.
 * A second screen wanting a side panel should use this rather than building its
 * own, which is how two panels end up disagreeing about a radius.
 *
 * Three properties it exists to guarantee:
 *
 * - **It never moves.** `fixed` to the viewport, so scrolling the content
 *   behind it — a résumé that is several pages long — cannot shift it. A
 *   control column that scrolls away from the thing it controls is a column
 *   you have to chase.
 * - **It is vertically centred**, so it reads as an object resting on the page
 *   rather than as a second column of chrome filling the height.
 * - **Its contents stay reachable.** Bounded by the viewport with its own
 *   scroll region, because "never scrolls" taken literally would delete every
 *   control below the fold on a short screen — the panel is fixed, the content
 *   inside it is not, and conflating those two is how a control gets clipped
 *   out of reach.
 *
 * Being `fixed` takes it out of flow, so **the host screen must reserve its
 * width** — otherwise it covers the content behind it. `--side-panel-w` is
 * published for exactly that, and the editor pads its canvas by it.
 */
export function SidePanel({
  label,
  side = 'right',
  header,
  footer,
  children,
  id,
  className,
}: SidePanelProps) {
  return (
    /*
     * `role="region"`, not an `<aside>`'s implicit `complementary`. A side
     * panel of controls for the document being edited is not tangential to the
     * task — it IS the task — and `complementary` tells a screen reader the
     * opposite. A named region is a landmark either way.
     */
    <div
      id={id}
      role="region"
      className={cx('side-panel', `side-panel--${side}`, className)}
      aria-label={label}
      /* Focusable, so a skip link can land here rather than only near here. */
      tabIndex={-1}
    >
      {header && <div className="side-panel__head">{header}</div>}
      <div className="side-panel__body">{children}</div>
      {footer && <div className="side-panel__foot">{footer}</div>}
    </div>
  );
}
