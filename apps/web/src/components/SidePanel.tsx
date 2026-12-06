import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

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
      data-slot="side-column"
      className={cn(
        'fixed top-(--app-frame) bottom-(--app-frame) z-25 flex w-(--side-panel-w) flex-col gap-[14px] overflow-hidden',
        side === 'right'
          ? 'right-(--side-panel-gutter)'
          : 'left-(--side-panel-gutter)',
        /* The guest pages' header is above the page, not over it. */
        'in-data-guest:top-19',
        /* Narrow viewports stack: a pinned column would cover the document. */
        'max-[60rem]:static max-[60rem]:w-auto max-[60rem]:overflow-visible',
        className,
      )}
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
    <div
      className={cn(
        'flex flex-none flex-col gap-(--space-3) rounded-(--radius-2xl) bg-(--color-surface) p-[18px] shadow-[inset_0_0_0_1px_var(--color-border),var(--shadow-sm),var(--shadow-md)]',
        /* `min-h-0` is what lets it shrink inside the column and scroll. */
        grow && 'min-h-0 flex-auto pr-[6px] max-[60rem]:pr-[18px]',
        className,
      )}
    >
      {header && (
        <div className={grow ? 'flex-none pr-[12px]' : undefined}>{header}</div>
      )}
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
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-[9px] overflow-y-auto overscroll-contain pr-[12px] max-[60rem]:overflow-visible',
        more &&
          '[mask-image:linear-gradient(to_bottom,#000_calc(100%-48px),transparent)]',
      )}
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
      data-slot="side-panel"
      className={cn(
        'fixed top-[50%] [transform:translateY(-50%)] z-25 w-(--side-panel-w) max-h-[calc(100vh_-_40px_-_var(--side-panel-reserve,_0px))] flex flex-col gap-[18px] [background:var(--panel-glass-bg,_var(--color-surface))] [backdrop-filter:var(--panel-blur)] rounded-(--radius-2xl) shadow-[0_2px_6px_oklch(0.4_0.03_60_/_0.06),_0_22px_50px_-22px_oklch(0.4_0.03_60_/_0.45),_var(--ring-inset)] overflow-hidden p-[16px] focus-visible:outline-2 focus-visible:outline-(--color-accent) focus-visible:outline-offset-[2px] max-[60rem]:static max-[60rem]:[transform:none] max-[60rem]:w-auto max-[60rem]:max-h-none max-[60rem]:overflow-visible',
        /* Centred in the window below the guest pages' header. */
        'min-[60.0625rem]:in-data-guest:top-[calc(50%+2.375rem)] min-[60.0625rem]:in-data-guest:max-h-[calc(100vh-4.75rem-40px-var(--side-panel-reserve,0px))]',
        side === 'right'
          ? 'right-(--side-panel-gutter)'
          : 'left-(--side-panel-gutter)',
        className,
      )}
      aria-label={label}
      /* Focusable, so a skip link can land here rather than only near here. */
      tabIndex={-1}
    >
      {header && <div className="flex-none">{header}</div>}
      <div className="flex-1 min-h-0 flex flex-col gap-[18px] overflow-y-auto overscroll-contain pe-(--space-1) -me-(--space-1) max-[60rem]:overflow-visible">
        {children}
      </div>
      {footer && (
        <div className="flex-none flex items-center justify-end gap-(--space-2) border-t border-t-(--color-border) pt-(--space-4)">
          {footer}
        </div>
      )}
    </div>
  );
}
