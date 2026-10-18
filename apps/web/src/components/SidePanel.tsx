import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import './side-panel.css';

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

export interface SidePanelColumnProps {
  /** Names the column as a landmark. */
  label: string;
  side?: 'right' | 'left';
  children: ReactNode;
  className?: string;
}

/**
 * A full-height column of stacked panels docked to the side of the screen.
 *
 * The sibling of `SidePanel`, not a rival to it: one screen needs a single
 * centred panel (the editor), another needs two in sequence (the resume
 * preview — the score, then the account of what produced it). Both are "chrome
 * floating at an edge", and building the second separately is how two of them
 * end up disagreeing about a radius inside one release.
 *
 * The COLUMN is what never moves. A panel inside it may take the remaining
 * height and scroll its own contents — pass `grow` on that one. Everything
 * else keeps its natural height, because a scrollbar on a four-line card is
 * worse than no scrollbar at all.
 */
export function SidePanelColumn({
  label,
  side = 'right',
  children,
  className,
}: SidePanelColumnProps) {
  return (
    <div
      role="region"
      aria-label={label}
      className={cn('side-column', `side-column--${side}`, className)}
    >
      {children}
    </div>
  );
}

export interface SidePanelCardProps {
  children: ReactNode;
  /** Takes the column's remaining height and scrolls inside itself. */
  grow?: boolean;
  /** Chrome above the scrolling area. Only meaningful with `grow`. */
  header?: ReactNode;
  className?: string;
}

/** One panel within a {@link SidePanelColumn}. */
export function SidePanelCard({
  children,
  grow,
  header,
  className,
}: SidePanelCardProps) {
  return (
    <div className={cn('side-card', grow && 'side-card--grow', className)}>
      {header && <div className="side-card__head">{header}</div>}
      {grow ? <ScrollingBody>{children}</ScrollingBody> : children}
    </div>
  );
}

/**
 * A card body that says when there is more below. An item cut off at the edge
 * reads as a rendering fault, and macOS hides the scrollbar that would have
 * said otherwise — so the last lines fade while anything is out of view.
 */
function ScrollingBody({ children }: { children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const measure = () =>
      setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 1);
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    observer?.observe(el);
    for (const child of Array.from(el.children)) observer?.observe(child);
    return () => {
      el.removeEventListener('scroll', measure);
      observer?.disconnect();
    };
  }, [children]);

  return (
    <div
      ref={body}
      className={cn('side-card__body', more && 'side-card__body--more')}
    >
      {children}
    </div>
  );
}

/**
 * A floating panel docked to the side of the screen, vertically centred.
 *
 * **Generic on purpose.** The resume editor is the first screen to need one,
 * but nothing here knows about resumes, templates or styles — it is a shape:
 * chrome that stays, a middle that scrolls, and a position that does not move.
 * A second screen wanting a side panel should use this rather than building its
 * own, which is how two panels end up disagreeing about a radius.
 *
 * Three properties it exists to guarantee:
 *
 * - **It never moves.** `fixed` to the viewport, so scrolling the content
 *   behind it — a resume that is several pages long — cannot shift it. A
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
      className={cn('side-panel', `side-panel--${side}`, className)}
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
